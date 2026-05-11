import { useState, useEffect } from "react"

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  )
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/**
 * Returns a Gravatar URL for the given email, or undefined if no email.
 * Uses SHA-256 hash (supported by Gravatar). Falls back to `retro` identicon.
 */
export function useGravatarUrl(
  email: string | null | undefined,
  size = 80,
): string | undefined {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!email) {
      setUrl(undefined)
      return
    }
    let cancelled = false
    sha256Hex(email.trim().toLowerCase()).then((hash) => {
      if (!cancelled) {
        setUrl(
          `https://www.gravatar.com/avatar/${hash}?d=retro&s=${size}`,
        )
      }
    })
    return () => {
      cancelled = true
    }
  }, [email, size])

  return url
}
