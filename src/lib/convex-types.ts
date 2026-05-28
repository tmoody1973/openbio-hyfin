import type { api } from '@convex/_generated/api';
import type { FunctionReturnType } from 'convex/server';

// The augmented profile-link shape returned by `links.getBySlug`
// (a `links` document plus `isOwner` / `isPremium`). Replaces the old
// `RouterOutputs['profileLink']['getByLink']` across the profile UI.
export type ProfileLink = NonNullable<
  FunctionReturnType<typeof api.links.getBySlug>
>;
