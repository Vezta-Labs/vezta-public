"use client"

import { useState, useEffect, useSyncExternalStore } from "react"

export function useMediaQuery(query: string): boolean {
  const subscribe = (callback: () => void) => {
    const mql = window.matchMedia(query)
    mql.addEventListener("change", callback)
    return () => mql.removeEventListener("change", callback)
  }

  const getSnapshot = () => window.matchMedia(query).matches

  // Default to true for desktop-first (min-width queries) during SSR
  const getServerSnapshot = () => query.includes("min-width")

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useIsMobile(): boolean {
  return useMediaQuery("(max-width: 1023px)")
}

export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 1024px)")
}

export function useIsXlDesktop(): boolean {
  return useMediaQuery("(min-width: 1280px)")
}
