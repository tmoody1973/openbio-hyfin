import { v } from 'convex/values';
import {
  internalMutation,
  mutation,
  type QueryCtx,
  query,
} from './_generated/server';

// Public: the signed-in user's app record (null if not signed in / not synced yet).
export const current = query({
  args: {},
  handler: (ctx) => getCurrentUser(ctx),
});

// Toggle the weekly analytics-digest email preference for the signed-in user.
export const updateEmailDigest = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error('Not authenticated');
    }
    await ctx.db.patch(user._id, { emailDigest: args.enabled });
    return { emailDigest: args.enabled };
  },
});

// Called by the Clerk webhook (convex/http.ts) on user.created / user.updated.
export const upsertFromClerk = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await userByClerkId(ctx, args.clerkId);
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: args.email,
        name: args.name,
        image: args.image,
      });
      return;
    }
    await ctx.db.insert('users', {
      clerkId: args.clerkId,
      email: args.email,
      name: args.name,
      image: args.image,
      plan: 'free',
      aiCredits: 0,
      emailDigest: true,
    });
  },
});

// Called by the Clerk webhook on user.deleted.
export const deleteFromClerk = internalMutation({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const existing = await userByClerkId(ctx, args.clerkId);
    if (existing) {
      await ctx.db.delete(existing._id);
    }
  },
});

function userByClerkId(ctx: QueryCtx, clerkId: string) {
  return ctx.db
    .query('users')
    .withIndex('by_clerkId', (q) => q.eq('clerkId', clerkId))
    .unique();
}

async function getCurrentUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }
  return await userByClerkId(ctx, identity.subject);
}
