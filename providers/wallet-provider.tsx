"use client"

import { type ReactNode, useMemo } from "react"
import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
} from "@solana/wallet-adapter-react"
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom"
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare"
import { CoinbaseWalletAdapter } from "@solana/wallet-adapter-coinbase"
import { clusterApiUrl } from "@solana/web3.js"
import type { ConnectionConfig } from "@solana/web3.js"

const SOLANA_RPC =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl("mainnet-beta")

const SOLANA_WS =
  process.env.NEXT_PUBLIC_SOLANA_WS_URL || undefined

export function WalletProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new CoinbaseWalletAdapter(),
    ],
    [],
  )

  const config: ConnectionConfig = useMemo(
    () => ({
      commitment: "confirmed",
      ...(SOLANA_WS ? { wsEndpoint: SOLANA_WS } : {}),
    }),
    [],
  )

  return (
    <ConnectionProvider endpoint={SOLANA_RPC} config={config}>
      <SolanaWalletProvider wallets={wallets} autoConnect>
        {children}
      </SolanaWalletProvider>
    </ConnectionProvider>
  )
}
