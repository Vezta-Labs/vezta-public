"use client"
// [proprietary]

export type OrderSide = "yes" | "no"
export type OrderFormErrors = { amount?: string; side?: string }

export interface UseOrderFormOptions {
  balance: number
  minAmount?: number
}

export interface UseOrderFormReturn {
  amount: string
  side: OrderSide
  errors: OrderFormErrors
  isValid: boolean
  setAmount: (value: string) => void
  setSide: (side: OrderSide) => void
  validate: () => boolean
  reset: () => void
  parsedAmount: number
}

export function useOrderForm(_options: UseOrderFormOptions): UseOrderFormReturn {
  // [proprietary]
  throw new Error("Not implemented")
}
