import { clerkMiddleware } from '@clerk/nextjs/server';
import { neon } from '@neondatabase/serverless';
import { type NextRequest, NextResponse } from 'next/server';

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? 'openbio.app';
const IP_REGEX = /^\d+\.\d+\.\d+\.\d+/;

const PASSTHROUGH_PREFIXES = ['/api', '/trpc', '/_next', '/app'];

function isPassthrough(pathname: string) {
  return PASSTHROUGH_PREFIXES.some((p) => pathname.startsWith(p));
}

function isPlainLocalhost(hostname: string) {
  return (
    hostname === 'localhost' ||
    hostname.startsWith('localhost:') ||
    IP_REGEX.test(hostname)
  );
}

function getSubdomain(hostname: string): string | null {
  if (isPlainLocalhost(hostname)) {
    return null;
  }

  const clean = hostname.replace(`:${process.env.PORT ?? 3000}`, '');

  // Local dev: vanxh.localhost → ['vanxh', 'localhost']
  if (clean.endsWith('.localhost')) {
    const sub = clean.replace('.localhost', '');
    if (sub && sub !== 'www') {
      return sub;
    }
    return null;
  }

  // Only extract subdomains from the root domain
  if (!clean.endsWith(`.${ROOT_DOMAIN}`)) {
    return null;
  }

  const sub = clean.replace(`.${ROOT_DOMAIN}`, '');
  if (sub && sub !== 'www') {
    return sub;
  }

  return null;
}

function isCustomDomain(hostname: string) {
  return !hostname.endsWith(ROOT_DOMAIN) && !isPlainLocalhost(hostname);
}

async function resolveCustomDomain(hostname: string): Promise<string | null> {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    return null;
  }
  const sql = neon(dbUrl);
  const rows = await sql(
    'SELECT link FROM link WHERE custom_domain = $1 LIMIT 1',
    [hostname]
  );
  return (rows[0] as { link: string } | undefined)?.link ?? null;
}

function rewriteToProfile(request: NextRequest, slug: string) {
  const url = request.nextUrl.clone();
  const pathname = request.nextUrl.pathname;
  url.pathname = `/${slug}${pathname === '/' ? '' : pathname}`;
  return NextResponse.rewrite(url);
}

// Clerk owns the `/app` auth guard: an unauthenticated request to a protected
// path is bounced to sign-up. Subdomain/custom-domain rewrites run first so
// public profile pages stay open.
export const proxy = clerkMiddleware(async (auth, request: NextRequest) => {
  const hostname = request.headers.get('host') ?? request.nextUrl.hostname;
  const pathname = request.nextUrl.pathname;

  // --- Subdomain rewrite: vanxh.openbio.app → /vanxh ---
  const subdomain = getSubdomain(hostname);
  if (subdomain) {
    if (isPassthrough(pathname)) {
      return NextResponse.next();
    }
    return rewriteToProfile(request, subdomain);
  }

  // --- Custom domain rewrite: mycool.site → /{link} ---
  if (isCustomDomain(hostname)) {
    if (isPassthrough(pathname)) {
      return NextResponse.next();
    }
    const linkSlug = await resolveCustomDomain(hostname);
    if (!linkSlug) {
      return NextResponse.next();
    }
    return rewriteToProfile(request, linkSlug);
  }

  // --- Auth guard ---
  const { userId } = await auth();
  const isAuthPage = [
    '/app/sign-in',
    '/app/sign-up',
    '/app/reset-password',
    '/app/sso-callback',
  ].some((path) => pathname.startsWith(path));

  if (
    !userId &&
    !isAuthPage &&
    ['/app', '/create-link'].some((path) => pathname.startsWith(path))
  ) {
    return NextResponse.redirect(
      new URL('/app/sign-up', request.nextUrl.origin)
    );
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
