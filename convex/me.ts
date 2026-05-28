import { query } from './_generated/server';

// Phase 1 smoke test: proves Clerk → Convex auth works.
// Returns the Clerk identity (subject = Clerk userId) when authenticated.
export const getIdentity = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }
    return { subject: identity.subject, email: identity.email };
  },
});
