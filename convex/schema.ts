import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const planValidator = v.union(
  v.literal('free'),
  v.literal('pro'),
  v.literal('business')
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    plan: planValidator,
    polarCustomerId: v.optional(v.string()),
    subscriptionId: v.optional(v.string()),
    subscriptionEndsAt: v.optional(v.number()),
    trialEndsAt: v.optional(v.number()),
    aiCredits: v.number(),
    aiCreditsResetAt: v.optional(v.number()),
    emailDigest: v.boolean(),
  })
    .index('by_clerkId', ['clerkId'])
    .index('by_email', ['email']),

  links: defineTable({
    slug: v.string(),
    userId: v.id('users'),
    name: v.string(),
    bio: v.optional(v.string()),
    image: v.optional(v.string()),
    // Bento cards: validated at the function boundary with the Zod
    // BentoSchema in src/types.ts (stored as an opaque array here).
    bento: v.array(v.any()),
    customDomain: v.optional(v.string()),
    theme: v.string(),
    accentColor: v.optional(v.string()),
    darkMode: v.boolean(),
    customFooter: v.optional(v.string()),
    isPublic: v.boolean(),
  })
    .index('by_slug', ['slug'])
    .index('by_userId', ['userId'])
    .index('by_customDomain', ['customDomain'])
    .index('by_isPublic', ['isPublic']),

  linkViews: defineTable({
    linkId: v.id('links'),
    ip: v.string(),
    userAgent: v.string(),
    referrer: v.optional(v.string()),
    country: v.optional(v.string()),
  }).index('by_linkId', ['linkId']),

  linkClicks: defineTable({
    linkId: v.id('links'),
    bentoId: v.string(),
    href: v.string(),
    ip: v.string(),
    userAgent: v.string(),
    referrer: v.optional(v.string()),
  }).index('by_linkId', ['linkId']),

  emailSubscribers: defineTable({
    linkId: v.id('links'),
    email: v.string(),
  }).index('by_linkId', ['linkId']),
});
