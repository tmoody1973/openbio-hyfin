'use client';

import { ThemeProvider } from '@/components/theme-provider';
import { env } from '@/env.mjs';
import { TRPCReactProvider } from '@/trpc/react';
import { useAuth } from '@clerk/nextjs';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import type React from 'react';

const convex = new ConvexReactClient(env.NEXT_PUBLIC_CONVEX_URL);

export default function ClientProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      <TRPCReactProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </TRPCReactProvider>
    </ConvexProviderWithClerk>
  );
}
