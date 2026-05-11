import { toast } from "@/lib/toast"
import { ApiClientError } from "./client"
import { ApiResponseError } from "./kubb-fetch"
export { ApiClientError } from "./client"
export { ApiResponseError } from "./kubb-fetch"

// Codes where the backend's message is already user-facing and specific
// (e.g. Polymarket CLOB returns geoblock reason, min-size rules, etc.)
// — prefer the server message over a generic canned string.
const PREFER_SERVER_MESSAGE = new Set<string>([
  "ORDER_REJECTED",
  "SLIPPAGE_EXCEEDED",
  "VALIDATION_ERROR",
  "INSUFFICIENT_SOL",
  "ORDER_EXECUTION_FAILED",
])

// Map known API error codes to user-friendly messages
const ERROR_MESSAGES: Record<string, string> = {
  // Auth
  INVALID_NONCE: "Sign-in expired. Please try again.",
  INVALID_SIGNATURE: "Wallet signature verification failed.",
  TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
  UNAUTHORIZED: "You must be signed in to do this.",
  FORBIDDEN: "You don't have permission for this action.",

  // Waitlist
  ALREADY_ON_WAITLIST: "This email is already on the waitlist.",
  INVALID_TWEET_URL: "That doesn't look like a valid tweet URL.",
  TWEET_NOT_FOUND: "We couldn't find that tweet. Try again in a moment.",

  // Trading
  INSUFFICIENT_BALANCE: "Insufficient balance to place this order.",
  ORDER_REJECTED: "Order was rejected by the exchange.",
  MARKET_CLOSED: "This market has been resolved and is no longer tradeable.",
  MARKET_NOT_TRADEABLE: "This market has been resolved and is no longer tradeable.",
  POSITION_NOT_FOUND: "Position not found.",
  SLIPPAGE_EXCEEDED: "Price moved too much. Try again with higher slippage.",
  WALLET_NOT_READY: "Your trading wallet is being set up. Please try again in a moment.",
  ORDER_EXECUTION_FAILED: "Order execution failed. Please try again.",

  // Wallet
  WALLET_NOT_FOUND: "Wallet not found.",
  SUB_WALLET_NOT_DEPLOYED: "Sub-wallet hasn't been deployed yet.",
  WITHDRAWAL_LIMIT_EXCEEDED: "Withdrawal exceeds your daily limit.",

  // KYC
  KYC_REQUIRED: "KYC verification is required for this action.",
  KYC_PENDING: "Your KYC verification is still being reviewed.",
  KYC_REJECTED: "Your KYC verification was not approved.",

  // Rate limits
  RATE_LIMITED: "Too many requests. Please wait a moment.",

  // DFlow
  DFLOW_TOKEN_MINT_FAILED: "Trade did not complete. Outcome tokens were not minted on-chain. Your funds should still be in your wallet.",

  // General
  NOT_FOUND: "The requested resource was not found.",
  VALIDATION_ERROR: "Please check your input and try again.",
  INTERNAL_ERROR: "Something went wrong. Please try again later.",
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError || error instanceof ApiResponseError) {
    const code = error.code
    // Prefer the server's specific message for these codes
    if (code && PREFER_SERVER_MESSAGE.has(code) && error.message) {
      return error.message
    }
    if (code && code in ERROR_MESSAGES) {
      return ERROR_MESSAGES[code]
    }
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return "An unexpected error occurred."
}

/** Detect Polymarket geoblock errors so the UI can open an educational modal. */
export function isPolymarketGeoblockError(error: unknown): boolean {
  const code =
    error instanceof ApiClientError || error instanceof ApiResponseError
      ? error.code
      : undefined
  if (code !== "ORDER_REJECTED") return false
  const msg = (error as Error).message || ""
  return /region|geoblock|restricted/i.test(msg)
}

/** Detect DFlow one-sided liquidity errors — the pool is too thin to close via sell. */
export function isDflowLiquidityError(error: unknown): boolean {
  const code =
    error instanceof ApiClientError || error instanceof ApiResponseError
      ? error.code
      : undefined
  if (code !== "CLOSE_ORDER_REJECTED" && code !== "QUOTE_UNAVAILABLE") return false
  const msg = (error as Error).message || ""
  return /quote/i.test(msg)
}

export interface InsufficientSolDetails {
  address?: string
  currentSol?: string
  requiredSol?: string
  minDeposit?: string
}

/**
 * Extract structured SOL-shortfall details from an `INSUFFICIENT_SOL` /
 * `INSUFFICIENT_SOL_FOR_INIT` error. Returns the parsed shape (or undefined
 * when the backend didn't include details — e.g. older deploys, or paths
 * where best-effort enrichment failed).
 */
export function getInsufficientSolDetails(
  error: unknown,
): InsufficientSolDetails | undefined {
  const details =
    error instanceof ApiClientError || error instanceof ApiResponseError
      ? error.details
      : undefined
  if (!details) return undefined
  const out: InsufficientSolDetails = {}
  if (typeof details.address === "string") out.address = details.address
  if (typeof details.currentSol === "string") out.currentSol = details.currentSol
  if (typeof details.requiredSol === "string") out.requiredSol = details.requiredSol
  if (typeof details.minDeposit === "string") out.minDeposit = details.minDeposit
  return out
}

/** Detect non-tradeable market errors — resolved, suspended, or cancelled. */
export function isMarketNotTradeableError(error: unknown): boolean {
  const code =
    error instanceof ApiClientError || error instanceof ApiResponseError
      ? error.code
      : undefined
  return code === "MARKET_NOT_TRADEABLE"
}

export function handleApiError(error: unknown) {
  const message = getErrorMessage(error)
  toast.error(message)
}

// For use in TanStack Query's onError callbacks
export function onMutationError(error: unknown) {
  handleApiError(error)
}
