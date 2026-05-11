"use client"

// Returned by the backend in the order response when source is 'dflow'
export interface DflowTransactionData {
  transaction: string // base64-encoded unsigned VersionedTransaction
  lastValidBlockHeight: number
  computeUnitLimit: number
  outAmount: string
  inAmount: string
  executionMode: "sync" | "async"
}

export type DflowTradeStatus = "idle" | "signing" | "submitting" | "confirming" | "success" | "error"

export function useDflowTrade() {
  // [proprietary]
  return {
    executeDflowTrade: async (_txData: DflowTransactionData) => null,
    status: "idle" as DflowTradeStatus,
    error: null,
    reset: () => {},
  }
}
