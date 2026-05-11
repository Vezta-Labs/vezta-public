"use client"

import { useQuery, keepPreviousData } from "@tanstack/react-query"
import type { CryptoTicker, CryptoTickerResponse } from "@/lib/types/crypto-ticker"

const INITIAL_TICKERS: CryptoTicker[] = [
  { symbol: "BTC", price: 92841, change24h: 0, isPrimary: false, coingeckoId: "bitcoin" },
  { symbol: "ETH", price: 3412, change24h: 0, isPrimary: false, coingeckoId: "ethereum" },
  { symbol: "SOL", price: 148.35, change24h: 0, isPrimary: true, coingeckoId: "solana" },
  { symbol: "TRUMP", price: 14.82, change24h: 0, isPrimary: false, coingeckoId: "official-trump" },
  { symbol: "DOGE", price: 0.2841, change24h: 0, isPrimary: false, coingeckoId: "dogecoin" },
  { symbol: "XRP", price: 2.34, change24h: 0, isPrimary: false, coingeckoId: "ripple" },
  { symbol: "BNB", price: 612.50, change24h: 0, isPrimary: false, coingeckoId: "binancecoin" },
  { symbol: "ADA", price: 0.7821, change24h: 0, isPrimary: false, coingeckoId: "cardano" },
]

async function fetchCryptoPrices(): Promise<CryptoTickerResponse> {
  const res = await fetch("/api/crypto-prices")
  if (!res.ok) throw new Error("Failed to fetch crypto prices")
  return res.json()
}

export function useCryptoPrices() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["crypto-prices"],
    queryFn: fetchCryptoPrices,
    refetchInterval: 60_000,
    staleTime: 55_000,
    gcTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  })

  return {
    tickers: data?.tickers ?? INITIAL_TICKERS,
    updatedAt: data?.updatedAt ?? null,
    isLoading,
    isError,
  }
}
