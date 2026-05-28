import { v } from 'convex/values';
import type { Doc } from './_generated/dataModel';
import {
  type MutationCtx,
  type QueryCtx,
  mutation,
  query,
} from './_generated/server';

// --- Plan limits (mirrors src/lib/plans.ts) ---
const LINK_LIMITS: Record<string, number> = {
  free: 1,
  pro: 5,
  business: Number.POSITIVE_INFINITY,
};

function getLinkLimit(plan: string): number {
  return LINK_LIMITS[plan] ?? 1;
}

// Premium = active paid subscription OR active trial. Timestamps are ms epochs.
function isUserPremium(user: Doc<'users'>): boolean {
  const now = Date.now();
  if (
    (user.plan === 'pro' || user.plan === 'business') &&
    user.subscriptionEndsAt &&
    user.subscriptionEndsAt > now
  ) {
    return true;
  }
  if (user.trialEndsAt && user.trialEndsAt > now) {
    return true;
  }
  return false;
}

// --- Slug validation (mirrors ValidLinkSchema + RESERVED_LINKS in src/types.ts) ---
const RESERVED_LINKS = new Set([
  'sign-up',
  'sign-in',
  'claim',
  'api',
  'actions',
  'app',
  'create-link',
  'twitter',
  'github',
  'linkedin',
  'instagram',
  'telegram',
  'discord',
  'youtube',
  'twitch',
  'about',
  'pricing',
  'contact',
  'privacy',
  'terms',
  'legal',
  'blog',
  'docs',
  'support',
  'help',
  'status',
  'jobs',
  'press',
  'partners',
  'developers',
  'security',
  'cookies',
  'settings',
  'profile',
  'account',
  'dashboard',
  'admin',
  'login',
  'logout',
  'signout',
  'auth',
  'oauth',
  'openbio',
]);

const SLUG_REGEX = /^[a-z0-9-]+$/;

function isValidSlug(slug: string): boolean {
  return (
    slug.length >= 3 &&
    slug.length <= 50 &&
    SLUG_REGEX.test(slug) &&
    !RESERVED_LINKS.has(slug)
  );
}

// --- Auth helpers ---
async function getCurrentUser(ctx: QueryCtx): Promise<Doc<'users'> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }
  return await ctx.db
    .query('users')
    .withIndex('by_clerkId', (q) => q.eq('clerkId', identity.subject))
    .unique();
}

async function requireUser(ctx: MutationCtx): Promise<Doc<'users'>> {
  const user = await getCurrentUser(ctx);
  if (!user) {
    throw new Error('Not authenticated');
  }
  return user;
}

async function getLinkBySlug(
  ctx: QueryCtx,
  slug: string
): Promise<Doc<'links'> | null> {
  return await ctx.db
    .query('links')
    .withIndex('by_slug', (q) => q.eq('slug', slug))
    .unique();
}

async function requireOwnedLink(
  ctx: MutationCtx,
  slug: string,
  userId: Doc<'users'>['_id']
): Promise<Doc<'links'>> {
  const link = await getLinkBySlug(ctx, slug);
  if (!link || link.userId !== userId) {
    throw new Error("You can't modify this profile link");
  }
  return link;
}

// --- Queries ---

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const link = await getLinkBySlug(ctx, args.slug);
    if (!link) {
      return null;
    }
    const current = await getCurrentUser(ctx);
    const owner = await ctx.db.get(link.userId);
    return {
      ...link,
      isOwner: current?._id === link.userId,
      isPremium: owner ? isUserPremium(owner) : false,
    };
  },
});

export const getByUser = query({
  args: {},
  handler: async (ctx) => {
    const current = await getCurrentUser(ctx);
    if (!current) {
      return [];
    }
    return await ctx.db
      .query('links')
      .withIndex('by_userId', (q) => q.eq('userId', current._id))
      .take(100);
  },
});

export const listPublic = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(args.limit ?? 20, 50);
    return await ctx.db
      .query('links')
      .withIndex('by_isPublic', (q) => q.eq('isPublic', true))
      .order('desc')
      .take(limit);
  },
});

export const slugAvailable = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    if (!isValidSlug(args.slug)) {
      return false;
    }
    const existing = await getLinkBySlug(ctx, args.slug);
    return existing === null;
  },
});

// --- Mutations ---

export const create = mutation({
  args: {
    slug: v.string(),
    name: v.optional(v.string()),
    bio: v.optional(v.string()),
    socials: v.optional(v.record(v.string(), v.string())),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const existingLinks = await ctx.db
      .query('links')
      .withIndex('by_userId', (q) => q.eq('userId', user._id))
      .take(100);
    const limit = getLinkLimit(user.plan);
    const canCreate = isUserPremium(user)
      ? existingLinks.length < limit
      : existingLinks.length < 1;
    if (!canCreate) {
      throw new Error("You can't create more profile links, upgrade your plan");
    }

    if (!isValidSlug(args.slug)) {
      throw new Error('This profile link is not available');
    }
    const existing = await getLinkBySlug(ctx, args.slug);
    if (existing) {
      throw new Error('This profile link is not available');
    }

    const linkId = await ctx.db.insert('links', {
      slug: args.slug,
      userId: user._id,
      name: args.name || args.slug,
      bio: args.bio || "I'm using OpenBio.app!",
      bento: generateInitialBento(args.socials ?? {}),
      theme: 'default',
      darkMode: false,
      isPublic: true,
    });
    return await ctx.db.get(linkId);
  },
});

export const update = mutation({
  args: {
    slug: v.string(),
    name: v.optional(v.string()),
    bio: v.optional(v.string()),
    image: v.optional(v.string()),
    theme: v.optional(v.string()),
    accentColor: v.optional(v.union(v.string(), v.null())),
    darkMode: v.optional(v.boolean()),
    customDomain: v.optional(v.union(v.string(), v.null())),
    customFooter: v.optional(v.union(v.string(), v.null())),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);

    if (args.customFooter !== undefined && !isUserPremium(user)) {
      throw new Error('Custom footer requires a Pro subscription');
    }
    if (args.customDomain !== undefined && !isUserPremium(user)) {
      throw new Error('Custom domains require a Pro subscription');
    }

    const { slug: _slug, ...rest } = args;
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) {
        patch[key] = value;
      }
    }
    await ctx.db.patch(link._id, patch);
    return await ctx.db.get(link._id);
  },
});

export const remove = mutation({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);
    await ctx.db.delete(link._id);
    return { success: true };
  },
});

export const createBento = mutation({
  args: { slug: v.string(), bento: v.any() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);
    const bento = [...link.bento, args.bento];
    await ctx.db.patch(link._id, { bento });
    return bento;
  },
});

export const updateBento = mutation({
  args: { slug: v.string(), bento: v.any() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);
    const bento = link.bento.map((b: { id: string }) =>
      b.id === args.bento.id ? args.bento : b
    );
    await ctx.db.patch(link._id, { bento });
    return bento;
  },
});

export const deleteBento = mutation({
  args: { slug: v.string(), bentoId: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);
    const bento = link.bento.filter(
      (b: { id: string }) => b.id !== args.bentoId
    );
    await ctx.db.patch(link._id, { bento });
    return bento;
  },
});

// Replace the entire bento array (used by drag-layout reordering and undo/redo).
export const setBento = mutation({
  args: { slug: v.string(), bento: v.array(v.any()) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const link = await requireOwnedLink(ctx, args.slug, user._id);
    await ctx.db.patch(link._id, { bento: args.bento });
    return args.bento;
  },
});

export const subscribe = mutation({
  args: { linkId: v.id('links'), email: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('emailSubscribers')
      .withIndex('by_linkId', (q) => q.eq('linkId', args.linkId))
      .collect();
    if (existing.some((s) => s.email === args.email)) {
      return { success: true, alreadySubscribed: true };
    }
    await ctx.db.insert('emailSubscribers', {
      linkId: args.linkId,
      email: args.email,
    });
    return { success: true, alreadySubscribed: false };
  },
});

// --- Initial bento generation (ported from profile-link.ts) ---

type Position = {
  sm: { x: number; y: number };
  md: { x: number; y: number };
};

function generateInitialBento(socials: Record<string, string>) {
  const bento: Array<{
    id: string;
    type: 'link';
    href: string;
    clicks: number;
    size: { sm: string; md: string };
    position: Position;
  }> = [];
  let position: Position = { sm: { x: 0, y: 0 }, md: { x: 0, y: 0 } };

  for (const [key, value] of Object.entries(socials)) {
    if (!value) {
      continue;
    }
    bento.push({
      id: crypto.randomUUID(),
      type: 'link',
      href: getSocialUrl(key, value),
      clicks: 0,
      size: { sm: '2x2', md: '2x2' },
      position,
    });
    position = getNextPosition(position);
  }
  return bento;
}

function getSocialUrl(key: string, value: string): string {
  if (key === 'linkedin') {
    return `https://www.linkedin.com/in/${value}`;
  }
  if (key === 'youtube') {
    return `https://www.youtube.com/@${value.replace('@', '')}`;
  }
  if (key === 'twitch') {
    return `https://www.twitch.tv/${value}`;
  }
  if (key === 'telegram') {
    return `https://t.me/${value}`;
  }
  return `https://${key}.com/${value}`;
}

function getNextPosition(pos: Position): Position {
  return {
    sm: {
      x: pos.sm.x % 2 === 0 ? pos.sm.x + 1 : 0,
      y: pos.sm.x % 2 === 0 ? pos.sm.y + 1 : pos.sm.y,
    },
    md: {
      x: pos.md.x % 4 === 0 ? pos.md.x + 1 : 0,
      y: pos.md.x % 4 === 0 ? pos.md.y + 1 : pos.md.y,
    },
  };
}
