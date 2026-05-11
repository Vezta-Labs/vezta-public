import { NextResponse, type NextRequest } from "next/server"
import {
  REFERRAL_COOKIE,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  isValidReferralCode,
} from "@/lib/referral"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code: rawCode } = await params
  const code = rawCode.trim()

  const isLoggedIn = request.cookies.get("logged_in")?.value === "1"
  const hasBetaAccess = request.cookies.get("beta_access")?.value === "1"
  const existingRef = request.cookies.get(REFERRAL_COOKIE)?.value

  const destination = isLoggedIn
    ? hasBetaAccess
      ? "/terminal"
      : `/access-key?ref=${encodeURIComponent(code)}`
    : `/waitlist?ref=${encodeURIComponent(code)}`

  const response = NextResponse.redirect(new URL(destination, request.url))

  // First-touch attribution: only set the cookie if one isn't already present
  // and the code matches the expected shape.
  if (!existingRef && isValidReferralCode(code)) {
    response.cookies.set(REFERRAL_COOKIE, code, {
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      httpOnly: false,
    })
  }

  return response
}
