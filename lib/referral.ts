export const REFERRAL_COOKIE = "vezta_ref"
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = 90 * 24 * 60 * 60
export const REFERRAL_CODE_PATTERN = /^[a-z0-9_-]{3,32}$/i

const DEFAULT_ORIGIN = "https://vezta.io"

export function buildReferralLink(referralCode: string, origin?: string): string {
  const base = origin ?? DEFAULT_ORIGIN
  return `${base}/r/${referralCode}`
}

export function readReferralCookie(): string | null {
  if (typeof document === "undefined") return null
  const match = document.cookie.match(/(?:^|; )vezta_ref=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

export function isValidReferralCode(code: string): boolean {
  return REFERRAL_CODE_PATTERN.test(code)
}
