// [proprietary]

export interface DflowQuoteResult {
  price: number | null
  shares: number | null
  fee: number | null
  isLoading: boolean
  error: string | null
}

interface UseDflowQuoteParams {
  marketId: string | undefined
  amount: number
  shares?: number
  side: "yes" | "no"
  intent: "buy" | "sell"
  enabled: boolean
}

export function useDflowQuote(_params: UseDflowQuoteParams): DflowQuoteResult {
  // [proprietary]
  throw new Error("Not implemented")
}
