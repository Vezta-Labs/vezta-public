import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Routes that require authentication
const PROTECTED_ROUTES = [
  "/terminal",
  "/discover",
  "/monitor",
  "/portfolio",
  "/settings",
  "/copy",
  "/rewards",
  "/notifications",
  "/trackers",
  "/analytics",
  "/ai-signals",
  "/events",
  "/event",
  "/market",
  "/top-traders",
  "/btc",
  "/help",
]

// Routes that should redirect to terminal if already authenticated AND has beta access
const AUTH_ROUTES = [
  "/login",
  "/waitlist",
]

// Routes that require authentication but NOT beta access
// (users can access these even without an access key activated)
const AUTH_NO_BETA_ROUTES = [
  "/access-key",
]

// Always public
const PUBLIC_ROUTES = [
  "/",
  "/onboarding",
  "/r",
  "/help",
]

export function proxy(_request: NextRequest) {
  // [proprietary]
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, logo, cover, polygon, solana (static assets)
     * - sitemap.xml, robots.txt (SEO files)
     * - all files (paths with extensions like .png, .svg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|logo|cover|polygon|solana|sitemap.xml|robots.txt|.*\\..*$).*)",
  ],
}

export { PROTECTED_ROUTES, AUTH_ROUTES, AUTH_NO_BETA_ROUTES, PUBLIC_ROUTES }
