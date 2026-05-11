/**
 * Kalshi serves user profile images at:
 *   https://kalshi-public-docs.s3.amazonaws.com/profile-pictures/<path>.webp
 *
 * Three kinds of profile_image_path values come back from the API:
 *   1. Preset names — `"galaxy"`, `"elements"`, `"bitcoin"`, `"ironman"`, `"nebula"`,
 *      `"trading"`, `"spaceship"`, etc. These resolve at the CDN above.
 *   2. User-uploaded with timestamp suffix — e.g. `"Soarin-2026-04-09 22:51:11"`.
 *      These exist in Kalshi's private bucket and are not publicly accessible
 *      via the `kalshi-public-docs` bucket.
 *   3. Default-pool placeholders — `"generated-profile-pool/v1/3669"`. Same issue:
 *      the bucket entry isn't publicly listed.
 *
 * For (1) we return a real URL. For (2) and (3) we return `null` and the caller
 * falls back to a deterministic colored initial so users still see a stable,
 * recognizable avatar.
 */
const KALSHI_PROFILE_CDN = "https://kalshi-public-docs.s3.amazonaws.com/profile-pictures"

/**
 * Returns a public CDN URL for a Kalshi profile image, or `null` if the path
 * isn't of a publicly-resolvable kind.
 */
export function kalshiAvatarUrl(profileImagePath: string | null | undefined): string | null {
  if (!profileImagePath) return null
  const path = profileImagePath.trim()
  if (!path) return null

  // Generated-pool placeholders aren't public — skip the network round-trip.
  if (path.startsWith("generated-profile-pool/")) return null

  // User uploads use the form `<nickname>-<YYYY-MM-DD HH:MM:SS>`. The space + colon
  // gives this away — these are also not in the public bucket.
  if (/-\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(path)) return null

  return `${KALSHI_PROFILE_CDN}/${encodeURIComponent(path)}.webp`
}

/**
 * 12-color palette anchored to the Vezta theme. Used for deterministic fallback
 * avatars when no public image URL is available.
 */
const AVATAR_COLORS = [
  { bg: "#1F3D2A", fg: "#86EFAC" }, // green
  { bg: "#1F2F3D", fg: "#7DD3FC" }, // sky
  { bg: "#3D2A1F", fg: "#FCD34D" }, // amber
  { bg: "#3D1F2A", fg: "#FDA4AF" }, // rose
  { bg: "#2A1F3D", fg: "#C4B5FD" }, // violet
  { bg: "#1F3D3D", fg: "#5EEAD4" }, // teal
  { bg: "#3D3D1F", fg: "#FDE68A" }, // yellow
  { bg: "#3D1F3D", fg: "#F0ABFC" }, // fuchsia
  { bg: "#2A3D1F", fg: "#BEF264" }, // lime
  { bg: "#1F2A3D", fg: "#93C5FD" }, // blue
  { bg: "#3D2A2A", fg: "#FCA5A5" }, // red
  { bg: "#2A3D2A", fg: "#A7F3D0" }, // emerald
] as const

/**
 * Pick a stable color pair for a nickname so the same trader always gets the
 * same fallback avatar across the app.
 */
export function avatarColorForNickname(nickname: string): { bg: string; fg: string } {
  let hash = 0
  for (let i = 0; i < nickname.length; i++) {
    hash = (hash << 5) - hash + nickname.charCodeAt(i)
    hash |= 0
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}
