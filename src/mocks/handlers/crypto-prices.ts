import { http, HttpResponse } from "msw"

const mockCryptoPrices = {
  tickers: [
    { symbol: "BTC", price: 92841, change24h: 2.14, isPrimary: false, coingeckoId: "bitcoin" },
    { symbol: "ETH", price: 3412, change24h: 1.87, isPrimary: false, coingeckoId: "ethereum" },
    { symbol: "SOL", price: 148.35, change24h: 4.21, isPrimary: true, coingeckoId: "solana" },
    { symbol: "TRUMP", price: 14.82, change24h: -3.45, isPrimary: false, coingeckoId: "official-trump" },
    { symbol: "DOGE", price: 0.2841, change24h: 8.12, isPrimary: false, coingeckoId: "dogecoin" },
    { symbol: "XRP", price: 2.34, change24h: 1.05, isPrimary: false, coingeckoId: "ripple" },
    { symbol: "BNB", price: 612.5, change24h: 0.73, isPrimary: false, coingeckoId: "binancecoin" },
    { symbol: "ADA", price: 0.7821, change24h: -1.32, isPrimary: false, coingeckoId: "cardano" },
  ],
  updatedAt: Date.now(),
}

export const cryptoPricesHandlers = [
  http.get("/api/crypto-prices", () => {
    return HttpResponse.json(mockCryptoPrices)
  }),
]
