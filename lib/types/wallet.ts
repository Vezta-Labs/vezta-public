export interface SubWallet {
  chain: 'polygon' | 'solana'
  address: string
  type: 'derived_keypair'
  deployed: boolean
  balance: {
    usdc: string
    positions?: number
  }
  approvalsSet?: boolean // polygon only
}

export interface WalletState {
  primaryWallet: {
    address: string
    chain: 'solana' | 'evm'
  }
  subWallets: {
    polygon: SubWallet
    solana: SubWallet
  }
  totalBalance: number // sum of both sub-wallet USDC balances
}
