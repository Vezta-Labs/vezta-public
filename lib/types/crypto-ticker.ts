export interface CryptoTicker {
  symbol: string
  price: number
  change24h: number
  isPrimary: boolean
  coingeckoId: string
}

export interface CryptoTickerResponse {
  tickers: CryptoTicker[]
  updatedAt: number
  isStale?: boolean
}
