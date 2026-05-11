import { createConfig as createWagmiConfig, http } from "wagmi"
import { polygon, mainnet, arbitrum, optimism, base } from "wagmi/chains"
import { injected, walletConnect } from "wagmi/connectors"
import type { WalletClient } from "viem"
import type { SignerWalletAdapter } from "@solana/wallet-adapter-base"

const WALLETCONNECT_PROJECT_ID =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || ""

const POLYGON_RPC_URL = process.env.NEXT_PUBLIC_POLYGON_RPC_URL

// Scoped wagmi config — only used within the deposit modal, NOT globally
export const depositWagmiConfig = createWagmiConfig({
  chains: [polygon, mainnet, arbitrum, optimism, base],
  connectors: [
    injected({ shimDisconnect: true }),
    ...(WALLETCONNECT_PROJECT_ID
      ? [walletConnect({ projectId: WALLETCONNECT_PROJECT_ID })]
      : []),
  ],
  transports: {
    [polygon.id]: http(POLYGON_RPC_URL),
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [base.id]: http(),
  },
  multiInjectedProviderDiscovery: true,
})

export function ensureLiFiBasicConfig(): void {
  // [proprietary]
}

export function initLiFiSdk(_options: {
  getWalletClient: () => Promise<WalletClient>
  switchChain: (chainId: number) => Promise<WalletClient | undefined>
  getWalletAdapter?: () => Promise<SignerWalletAdapter>
}): void {
  // [proprietary]
}

export function resetLiFiSdk(): void {
  // [proprietary]
}
