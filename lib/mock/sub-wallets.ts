import type { WalletState } from '@/lib/types/wallet'

export const mockSubWallets: WalletState = {
  primaryWallet: {
    address: '4RQ8yjeGKNTfUTBZt3vHUPFiqzSygq6rXFNkFoGmuDrQ',
    chain: 'solana',
  },
  subWallets: {
    polygon: {
      chain: 'polygon',
      address: '0x7a3B8c2D1e4F5a6B7c8D9e0F1a2B3c4D5e6F4f2E',
      type: 'derived_keypair',
      deployed: true,
      balance: { usdc: '1,842.50', positions: 5 },
      approvalsSet: true,
    },
    solana: {
      chain: 'solana',
      address: '7xKQjR5mNpW8vF3cL9dH2sA6bY4tE1uG0zX7kQ9mNp',
      type: 'derived_keypair',
      deployed: true,
      balance: { usdc: '625.30', positions: 2 },
    },
  },
  totalBalance: 2467.80,
}

/** Get the sub-wallet balance (as number) for a given market source */
export function getSubWalletBalance(source: 'polymarket' | 'kalshi'): number {
  const wallet = source === 'polymarket'
    ? mockSubWallets.subWallets.polygon
    : mockSubWallets.subWallets.solana
  return parseFloat(wallet.balance.usdc.replace(/,/g, ''))
}

/** Get the chain label for a market source */
export function getChainForSource(source: 'polymarket' | 'kalshi'): 'polygon' | 'solana' {
  return source === 'polymarket' ? 'polygon' : 'solana'
}

/** Get human-readable chain name */
export function getChainDisplayName(source: 'polymarket' | 'kalshi' | 'dflow'): string {
  return source === 'polymarket' ? 'Polygon' : 'Solana'
}
