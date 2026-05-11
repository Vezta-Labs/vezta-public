import type { Tier } from "@/lib/share-card/tier"

const SLOGANS: Record<Tier, readonly string[]> = {
  LEGENDARY: [
    "Legendary call.",
    "Diamond hands.",
    "Read the room.",
    "Top of the leaderboard.",
    "Saw it coming.",
  ],
  STRONG: [
    "Strong conviction.",
    "Patience pays off.",
    "Numbers don't lie.",
    "Called it.",
    "Edge confirmed.",
  ],
  SOLID: [
    "Solid move.",
    "Number go up.",
    "Trust the process.",
    "Slow and steady.",
    "On the board.",
  ],
  NEUTRAL: [
    "Flat for now.",
    "Holding the line.",
    "Patience.",
    "It is what it is.",
    "Stay sharp.",
  ],
  ROUGH: [
    "Rough one.",
    "Tomorrow's another day.",
    "Down, not out.",
    "Tuition paid.",
    "Back at it.",
  ],
}

export function pickSlogan(tier: Tier, seed: number, fallback?: string): string {
  const list = SLOGANS[tier]
  if (!list || list.length === 0) return fallback ?? ""
  const idx = ((seed % list.length) + list.length) % list.length
  return list[idx]
}
