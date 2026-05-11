"use client"

import { useQuery } from "@tanstack/react-query"

// Polymarket's own geoblock endpoint. Authoritative — CLOB will reject the
// order if this says blocked=true, and accept it otherwise. Using this instead
// of a hardcoded country list means the UI stays aligned with CLOB's policy
// with zero maintenance.
const POLYMARKET_GEOBLOCK_URL = "https://polymarket.com/api/geoblock"

interface PolymarketGeoblockResult {
  blocked: boolean
  country: string | null
  region: string | null
}

export function usePolymarketGeoblock() {
  const { data, isLoading } = useQuery<PolymarketGeoblockResult>({
    queryKey: ["polymarket-geoblock"],
    queryFn: async () => {
      try {
        const res = await fetch(POLYMARKET_GEOBLOCK_URL, {
          headers: { Accept: "application/json" },
        })
        if (!res.ok) {
          return { blocked: false, country: null, region: null }
        }
        const json = (await res.json()) as {
          blocked?: boolean
          country?: string
          region?: string
        }
        return {
          blocked: Boolean(json.blocked),
          country: json.country ?? null,
          region: json.region ?? null,
        }
      } catch {
        // Fail open on network error — CLOB will still reject at order time
        // with our existing ORDER_REJECTED → geoblock-gate handling.
        return { blocked: false, country: null, region: null }
      }
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 2,
  })

  return {
    isPolymarketBlocked: data?.blocked ?? false,
    country: data?.country ?? null,
    region: data?.region ?? null,
    isLoading,
  }
}
