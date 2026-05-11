import { NextResponse } from "next/server"
import type { CryptoTicker, CryptoTickerResponse } from "@/lib/types/crypto-ticker"

const TOKEN_MAP: { symbol: string; id: string; isPrimary: boolean }[] = [
  { symbol: "BTC", id: "bitcoin", isPrimary: false },
  { symbol: "ETH", id: "ethereum", isPrimary: false },
  { symbol: "SOL", id: "solana", isPrimary: true },
  { symbol: "TRUMP", id: "official-trump", isPrimary: false },
  { symbol: "DOGE", id: "dogecoin", isPrimary: false },
  { symbol: "XRP", id: "ripple", isPrimary: false },
  { symbol: "BNB", id: "binancecoin", isPrimary: false },
  { symbol: "ADA", id: "cardano", isPrimary: false },
]

const CACHE_TTL_MS = 25_000
let cache: { data: CryptoTickerResponse; fetchedAt: number } | null = null

export async function GET() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return NextResponse.json(cache.data)
  }

  try {
    const ids = TOKEN_MAP.map((t) => t.id).join(",")
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
      { cache: "no-store" },
    )

    if (!res.ok) throw new Error(`CoinGecko ${res.status}`)

    const raw = await res.json()
    const tickers: CryptoTicker[] = TOKEN_MAP.map((token) => ({
      symbol: token.symbol,
      price: raw[token.id]?.usd ?? 0,
      change24h: raw[token.id]?.usd_24h_change ?? 0,
      isPrimary: token.isPrimary,
      coingeckoId: token.id,
    }))

    const data: CryptoTickerResponse = { tickers, updatedAt: Date.now() }
    cache = { data, fetchedAt: Date.now() }

    return NextResponse.json(data)
  } catch {
    if (cache) {
      return NextResponse.json({ ...cache.data, isStale: true })
    }
    return NextResponse.json({ error: "Failed to fetch prices" }, { status: 502 })
  }
}
