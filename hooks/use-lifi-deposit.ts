"use client"

import type { Process, Route } from "@lifi/sdk"
import type { QueryClient } from "@tanstack/react-query"
import type { Connector } from "wagmi"

// Token with balance info
export interface TokenWithBalance {
  address: string
  symbol: string
  name: string
  decimals: number
  chainId: number
  chainName: string
  logoURI?: string
  priceUSD: string
  amount: string // raw amount in smallest unit
  formattedAmount: string // human-readable
  usdValue: number
}

export type DepositFlowState =
  | "idle"
  | "connecting"
  | "fetching-balances"
  | "ready" // balances loaded, pick token
  | "fetching-quote"
  | "quoted" // quote ready, show conversion
  | "executing" // swap/bridge in progress
  | "confirming"
  | "completed"
  | "failed"

export type ConnectedWalletInfo = {
  address: string
  type: "evm" | "solana"
  connectorName: string
  connectorIcon?: string
}

export type FeeLineItem = {
  label: string
  amountUSD: string
}

export type QuoteBreakdown = {
  fromAmountUSD: string
  toAmountUSD: string
  fromToken: string
  fromChain: string
  toToken: string
  toChain: string
  feeItems: FeeLineItem[]
  itemizedFeesUSD: string
  slippageUSD: string
  totalCostUSD: string
  impliedRate: number | null
  totalFeesUSD: string
  lossPercent: number
  isHighLoss: boolean
  isHighSlippage: boolean
  currentSubWalletSol: number
  thresholdSol: number
  neededSol: number
}

export function useLiFiDeposit(
  _appQueryClient?: QueryClient,
  _currentSubWalletSol: number = 0,
) {
  // [proprietary]
  return {
    flowState: "idle" as DepositFlowState,
    error: null as string | null,
    connectedWallet: null as ConnectedWalletInfo | null,
    tokens: [] as TokenWithBalance[],
    selectedToken: null as TokenWithBalance | null,
    quote: null as Route | null,
    quoteBreakdown: null as QuoteBreakdown | null,
    executionProgress: [] as Process[],
    txHash: null as string | null,
    isDirectTransfer: false,
    connectEVM: async (_connector: Connector) => {},
    connectSolana: async (_walletName: string) => {},
    reconnectSaved: async (): Promise<boolean> => false,
    fetchBalances: async () => {},
    fetchQuote: async (_token: TokenWithBalance, _amount: string, _venue: string, _dest: string) => {},
    cancelQuote: () => {},
    refreshQuote: async () => {},
    execute: async (_venue: string) => {},
    setSelectedToken: (_token: TokenWithBalance | null) => {},
    reset: () => {},
    disconnectWallet: () => {},
    getSavedWallet: () => null,
    clearSavedWallet: () => {},
    setError: (_error: string | null) => {},
    setFlowState: (_state: DepositFlowState) => {},
  }
}
