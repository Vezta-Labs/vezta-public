"use client"

import { useEffect } from "react"
import { api } from "@/lib/api/client"

/**
 * Tracks a one-time feature use for mission progress.
 * Fires once per feature per browser (uses localStorage to deduplicate).
 */
export function useFeatureTracking(feature: string, isAuthenticated: boolean) {
  useEffect(() => {
    if (!isAuthenticated) return
    const key = `vezta:feature:${feature}`
    if (typeof window === "undefined") return
    if (localStorage.getItem(key)) return

    localStorage.setItem(key, "1")

    api
      .post("/rewards/missions/feature-use", { feature })
      .catch(() => {
        // Non-critical — don't block the page if this fails
        localStorage.removeItem(key)
      })
  }, [feature, isAuthenticated])
}
