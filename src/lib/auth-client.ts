import { polarClient } from '@polar-sh/better-auth';
import { createAuthClient } from 'better-auth/react';

// Auth is handled by Clerk. This client is retained only for Polar billing
// (checkout + customer portal) via the Better Auth Polar plugin.
export const authClient = createAuthClient({
  plugins: [polarClient()],
});
