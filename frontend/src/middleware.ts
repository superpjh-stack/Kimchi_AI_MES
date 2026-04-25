import { NextRequest, NextResponse } from 'next/server';

// Routes that require authentication
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/incoming',
  '/inventory',
  '/production',
  '/quality',
  '/shipment',
  '/fermentation',
  '/ai-monitor',
  '/ai-agent',
  '/reports',
  '/kpi',
  '/admin',
  '/master',
  '/data-hub',
];

// Routes that are always public
const PUBLIC_PATHS = ['/login', '/api'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Allow root (it redirects to /dashboard on the client)
  if (pathname === '/') {
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  // Check for refreshToken httpOnly cookie (set by backend on login)
  const refreshToken = req.cookies.get('refreshToken');

  if (!refreshToken) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
