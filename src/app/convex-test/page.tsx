'use client';

// THROWAWAY Phase 1 smoke-test page — delete once Phase 3 builds the real
// Clerk sign-in UI. Proves the Clerk → Convex auth pairing end-to-end.
import { SignInButton, SignOutButton } from '@clerk/nextjs';
import {
  AuthLoading,
  Authenticated,
  Unauthenticated,
  useQuery,
} from 'convex/react';
import { api } from '../../../convex/_generated/api';

function Identity() {
  const identity = useQuery(api.me.getIdentity);

  if (identity === undefined) {
    return <p>Loading identity from Convex…</p>;
  }

  return (
    <pre style={{ background: '#111', color: '#0f0', padding: 16 }}>
      Token identity: {JSON.stringify(identity, null, 2)}
    </pre>
  );
}

function SyncedUser() {
  const user = useQuery(api.users.current);

  if (user === undefined) {
    return <p>Loading user record from Convex…</p>;
  }

  return (
    <pre style={{ background: '#111', color: '#6cf', padding: 16 }}>
      users.current (webhook-synced):{'\n'}
      {user === null
        ? '— no users doc yet (webhook not configured, or sign up a NEW account) —'
        : JSON.stringify(user, null, 2)}
    </pre>
  );
}

export default function ConvexTestPage() {
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 560, padding: 40 }}>
      <h1>Clerk ↔ Convex smoke test</h1>
      <AuthLoading>
        <p>Loading auth…</p>
      </AuthLoading>
      <Unauthenticated>
        <p>Not signed in.</p>
        <SignInButton
          fallbackRedirectUrl="/convex-test"
          mode="modal"
          signUpFallbackRedirectUrl="/convex-test"
        />
      </Unauthenticated>
      <Authenticated>
        <p>Signed in via Clerk.</p>
        <SignOutButton />
        <Identity />
        <SyncedUser />
      </Authenticated>
    </div>
  );
}
