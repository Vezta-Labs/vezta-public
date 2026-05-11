// LI.FI chain IDs
export const POLYGON_CHAIN_ID = 137
export const SOLANA_CHAIN_ID = 1151111081099710 // LI.FI's Solana chain ID
export const ETHEREUM_CHAIN_ID = 1
export const ARBITRUM_CHAIN_ID = 42161
export const OPTIMISM_CHAIN_ID = 10
export const BASE_CHAIN_ID = 8453

// Stablecoin addresses per chain
export const POLYGON_USDC = "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174" // USDC.e — LiFi-quoted destination for cross-chain bridges; backend auto-wraps to pUSD post-arrival
export const POLYGON_PUSD = "0xC011a7E12a19f7B1f670d46F03B03f3342E82DFB" // pUSD (Polymarket USD) — V2 trading collateral, 1:1 USDC wrapper, 6 decimals
export const SOLANA_USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
// LI.FI canonical native SOL = Solana System Program ID. The SDK keys native
// SOL balance under this address (see SolSystemProgram in @lifi/sdk
// constants.js + getSolanaBalance.js). Earlier versions used the wSOL mint
// "So11...112" here, which made executeRoute throw `[BalanceError] The
// balance is too low` for any user without a pre-existing wSOL ATA.
export const SOLANA_NATIVE_ADDRESS = "11111111111111111111111111111111"
// wSOL SPL mint — only for scanning user SPL token accounts or computing a
// wSOL ATA. Not a valid `fromToken` for LI.FI quotes against native SOL.
export const WSOL_MINT = "So11111111111111111111111111111111111111112"

// Same-chain stablecoins on the venue's chain that route via direct ERC-20/SPL transfer
// (no LiFi quote, no swap). Backend accepts both pUSD and USDC.e and wraps the latter
// post-arrival via the CollateralOnramp contract.
export const POLYMARKET_DIRECT_TRANSFER_TOKENS = [
  POLYGON_USDC.toLowerCase(),
  POLYGON_PUSD.toLowerCase(),
]

// Venue configuration
export type Venue = "polymarket" | "kalshi"

export const VENUE_CONFIG = {
  polymarket: {
    label: "Polymarket",
    chain: "Polygon",
    chainId: POLYGON_CHAIN_ID,
    usdcAddress: POLYGON_USDC, // LiFi-bridged destination (USDC.e); BE auto-wraps to pUSD
    collateralAddress: POLYGON_PUSD, // Trading collateral (pUSD); destination for same-chain direct transfers
    directTransferTokens: POLYMARKET_DIRECT_TRANSFER_TOKENS,
    logo: "/polymarket/logos/icon-blue.svg",
    logoBg: "#2E5CFF",
  },
  kalshi: {
    label: "Kalshi",
    chain: "Solana",
    chainId: SOLANA_CHAIN_ID,
    usdcAddress: SOLANA_USDC,
    collateralAddress: SOLANA_USDC,
    directTransferTokens: [SOLANA_USDC.toLowerCase(), SOLANA_NATIVE_ADDRESS.toLowerCase()],
    logo: "/kalshi/Kalshi_idXAaM9M7o_4.svg",
    logoBg: "#00D26A",
  },
} as const

// EVM chains supported for token deposits
export const SUPPORTED_EVM_CHAINS = [
  ETHEREUM_CHAIN_ID,
  POLYGON_CHAIN_ID,
  ARBITRUM_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  BASE_CHAIN_ID,
]

// Chain metadata for display
export const CHAIN_META: Record<number, { name: string; shortName: string; icon: string }> = {
  [ETHEREUM_CHAIN_ID]: { name: "Ethereum", shortName: "ETH", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/ethereum.svg" },
  [POLYGON_CHAIN_ID]: { name: "Polygon", shortName: "POL", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/polygon.svg" },
  [ARBITRUM_CHAIN_ID]: { name: "Arbitrum", shortName: "ARB", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/arbitrum.svg" },
  [OPTIMISM_CHAIN_ID]: { name: "Optimism", shortName: "OP", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/optimism.svg" },
  [BASE_CHAIN_ID]: { name: "Base", shortName: "BASE", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/base.svg" },
  [SOLANA_CHAIN_ID]: { name: "Solana", shortName: "SOL", icon: "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/solana.svg" },
}

// Set of supported chain IDs for fast lookup (filters out testnets)
export const SUPPORTED_CHAIN_IDS = new Set([
  ...SUPPORTED_EVM_CHAINS,
  SOLANA_CHAIN_ID,
])

// Tokens we treat as $1.00 stablecoins regardless of LiFi's reported priceUSD.
// LiFi's price feed is unreliable for new pegged tokens (e.g. pUSD, launched
// 2026-04-28) — it reads from low-liquidity pools and returns ~$1.10, which
// makes a $2 deposit silently send only ~1.82 tokens. The direct-transfer
// lists already enumerate the tokens we know are 1:1 USD wrappers, so we
// reuse them here.
export function isPeggedStable(chainId: number, address: string): boolean {
  const cfg = chainId === POLYGON_CHAIN_ID
    ? VENUE_CONFIG.polymarket
    : chainId === SOLANA_CHAIN_ID
      ? VENUE_CONFIG.kalshi
      : null
  if (!cfg) return false
  const lower = address.toLowerCase()
  // SOL is in directTransferTokens for same-chain SPL transfers, but it is
  // not a $1.00 stablecoin — its price must come from LI.FI.
  if (lower === SOLANA_NATIVE_ADDRESS.toLowerCase()) return false
  return (cfg.directTransferTokens as readonly string[]).includes(lower)
}

// Token logo overrides for tokens LI.FI doesn't have icons for.
// Key: `${chainId}:${address.toLowerCase()}`
export const TOKEN_LOGO_OVERRIDES: Record<string, string> = {
  [`${POLYGON_CHAIN_ID}:${POLYGON_PUSD.toLowerCase()}`]: "/polymarket/logos/icon-blue.svg",
}

// Minimum deposit in USD
export const MIN_DEPOSIT_USD = 1.0

// Quote refresh interval in ms
export const QUOTE_REFRESH_INTERVAL = 30_000

// Default slippage (0.5%)
export const DEFAULT_SLIPPAGE = 0.005

// Retention floor of native SOL for the Solana sub-wallet to cover ongoing
// trading-fee txs the backend server-signs from it. ~0.005 SOL ≈ $0.40 covers
// one ATA rent (~0.002 SOL, reclaimable) plus ~100 base tx fees (5,000 lamports
// each). The rare one-time DFlow market-init rent (~0.02 SOL) is a separate
// concern handled by `MIN_SOL_LAMPORTS_FOR_INIT` and `SolRequiredGate` — we do
// NOT try to satisfy that gate at deposit time.
export const SOL_TRADING_THRESHOLD = 0.005
