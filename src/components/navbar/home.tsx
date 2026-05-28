'use client';

import { NavbarShell } from '@/components/navbar/shared';
import { GradientButton } from '@/components/ui/gradient-button';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';

export default function HomeNavbar() {
  const { isSignedIn } = useUser();

  return (
    <NavbarShell>
      <Link
        href="/explore"
        className="text-muted-foreground text-sm transition-colors hover:text-foreground"
      >
        Explore
      </Link>
      {!isSignedIn && (
        <Link
          href="/app/sign-in"
          className="text-muted-foreground text-sm transition-colors hover:text-foreground"
        >
          Sign in
        </Link>
      )}
      <Link href={isSignedIn ? '/app' : '/claim-link'}>
        <GradientButton size="sm">
          {isSignedIn ? 'Go to App' : 'Get Started'}
        </GradientButton>
      </Link>
    </NavbarShell>
  );
}
