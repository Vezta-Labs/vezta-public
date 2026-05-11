"use client"

import type { Process, Route } from "@lifi/sdk"
import type { TokenWithBalance, ConnectedWalletInfo, DepositFlowState, QuoteBreakdown } from "@/hooks/use-lifi-deposit"
import type { Venue } from "@/lib/lifi/constants"

interface ExecuteStepProps {
  venue: Venue
  selectedToken: TokenWithBalance | null
  connectedWallet: ConnectedWalletInfo | null
  subWalletAddress: string
  flowState: DepositFlowState
  error: string | null
  executionProgress: Process[]
  onFetchQuote: (token: TokenWithBalance, amount: string, venue: Venue, destAddress: string) => void
  onExecute: (venue: Venue) => void
  onBack: () => void
  onClose: () => void
  quote: Route | null
  quoteBreakdown: QuoteBreakdown | null
  onCancelQuote: () => void
  isDirectTransfer: boolean
}

export function ExecuteStep(_props: ExecuteStepProps) {
  // [proprietary]
  return null
}
