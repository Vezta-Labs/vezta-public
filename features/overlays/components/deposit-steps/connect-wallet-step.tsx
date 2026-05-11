"use client"

import { useState, useRef, useEffect } from "react"
import { getConnectors } from "wagmi/actions"
import { useWallet } from "@solana/wallet-adapter-react"
import { WalletReadyState } from "@solana/wallet-adapter-base"
import { Wallet, ArrowLeft, X, Loader2, MoreVertical } from "lucide-react"
import { cn, shortenAddress } from "@/lib/utils"
import { depositWagmiConfig } from "@/lib/lifi/config"
import type { Connector } from "wagmi"
import type { Venue } from "@/lib/lifi/constants"
import type { ConnectedWalletInfo } from "@/hooks/use-lifi-deposit"

interface ConnectWalletStepProps {
  venue: Venue
  onWalletConnected: () => void
  onBack: () => void
  onClose: () => void
  connectEVM: (connector: Connector) => Promise<void>
  connectSolana: (walletName: string) => Promise<void>
  reconnectSaved: () => Promise<boolean>
  isConnecting: boolean
  error: string | null
  savedWallet: ConnectedWalletInfo | null
  onDisconnectSaved: () => void
}

export function ConnectWalletStep({
  venue,
  onWalletConnected,
  onBack,
  onClose,
  connectEVM,
  connectSolana,
  reconnectSaved,
  isConnecting,
  error,
  savedWallet,
  onDisconnectSaved,
}: ConnectWalletStepProps) {
  const [connectingId, setConnectingId] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { wallets: solanaWallets } = useWallet()
  const [isDetecting, setIsDetecting] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setIsDetecting(false), 2000)
    return () => clearTimeout(timer)
  }, [])

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [menuOpen])

  const evmConnectors = getConnectors(depositWagmiConfig)

  // Solana-native wallets that also implement EIP-6963 and announce themselves
  // as EVM providers. We hide them in the EVM section because they have a
  // dedicated row in the Solana section below — listing them twice confuses
  // users who pick "Phantom on Ethereum" and end up with an empty EVM balance.
  const SOLANA_NATIVE_EVM_HIDE = new Set([
    "Phantom",
    "Solflare",
    "Backpack",
    "Glow",
    "Jupiter",
  ])

  const installedSolanaWallets = solanaWallets.filter(
    (w) => w.readyState === WalletReadyState.Installed && w.adapter.name !== "MetaMask"
  )

  async function handleEvmConnect(connector: Connector) {
    setConnectingId(connector.id)
    try {
      await connectEVM(connector)
      onWalletConnected()
    } catch {
      // error is handled by parent via error prop
    } finally {
      setConnectingId(null)
    }
  }

  async function handleSolanaConnect(walletName: string) {
    setConnectingId(walletName)
    try {
      await connectSolana(walletName)
      onWalletConnected()
    } catch {
      // error is handled by parent via error prop
    } finally {
      setConnectingId(null)
    }
  }

  const walletConnectConnector = evmConnectors.find(
    (c) => c.id === "walletConnect"
  )
  // Only show connectors that have an icon, are NOT generic injected, and are
  // NOT Solana-native wallets pretending to be EVM via EIP-6963.
  const regularConnectors = evmConnectors.filter(
    (c) =>
      c.id !== "walletConnect" &&
      c.id !== "injected" &&
      c.icon &&
      !SOLANA_NATIVE_EVM_HIDE.has(c.name)
  )

  async function handleSavedWalletReconnect() {
    if (!savedWallet) return
    setConnectingId("saved")
    try {
      // Try silent reconnect first (no wallet popup)
      const success = await reconnectSaved()
      if (success) {
        onWalletConnected()
        return
      }
      // Fall back to full connect (will show popup)
      if (savedWallet.type === "evm") {
        const connector = evmConnectors.find(
          (c) => c.name === savedWallet.connectorName
        )
        if (connector) {
          await handleEvmConnect(connector)
        }
      } else {
        await handleSolanaConnect(savedWallet.connectorName)
      }
    } finally {
      setConnectingId(null)
    }
  }

  // Auto-reconnect on mount — skip the wallet picker if we can reconnect silently
  useEffect(() => {
    if (!savedWallet) return
    handleSavedWalletReconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-border">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-lg font-bold font-display">Connect Wallet</span>
        </div>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="px-6 py-5 space-y-5">
        <p className="text-xs text-muted-foreground">
          Connect your wallet and use any token
        </p>

        {/* Recently Connected Wallet */}
        {savedWallet && (
          <div className="space-y-1">
            <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-primary/30 bg-primary/5">
              <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                {savedWallet.connectorIcon ? (
                  <img
                    src={savedWallet.connectorIcon}
                    alt={savedWallet.connectorName}
                    className="h-6 w-6 object-contain"
                  />
                ) : (
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <button
                onClick={handleSavedWalletReconnect}
                disabled={isConnecting}
                className="flex-1 min-w-0 text-left"
              >
                <p className="text-sm font-semibold text-foreground truncate">
                  {shortenAddress(savedWallet.address)}
                </p>
              </button>
              <div className="flex items-center gap-2">
                {connectingId === "saved" ? (
                  <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-success uppercase tracking-wider">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    Last used
                  </span>
                )}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="h-6 w-6 rounded flex items-center justify-center hover:bg-secondary transition-colors"
                  >
                    <MoreVertical className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-7 z-50 w-32 rounded-lg border border-border bg-card shadow-lg py-1">
                      <button
                        onClick={() => {
                          setMenuOpen(false)
                          onDisconnectSaved()
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-destructive hover:bg-secondary transition-colors"
                      >
                        Disconnect
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVM Wallets — hidden when a saved wallet is available */}
        {!savedWallet && regularConnectors.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
              EVM Wallets
            </p>
            {regularConnectors.map((connector) => {
              const isThisConnecting = connectingId === connector.id
              return (
                <button
                  key={connector.id}
                  onClick={() => handleEvmConnect(connector)}
                  disabled={isConnecting}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-left",
                    isThisConnecting && "opacity-70"
                  )}
                >
                  <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                    {connector.icon ? (
                      <img
                        src={connector.icon}
                        alt={connector.name}
                        className="h-6 w-6 object-contain"
                      />
                    ) : (
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <span className="flex-1 text-sm font-semibold text-foreground">
                    {connector.name === "Injected" ? "Browser Extension" : connector.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Ethereum</span>
                    {isThisConnecting && (
                      <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Solana Wallets — hidden when a saved wallet is available */}
        {!savedWallet && installedSolanaWallets.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
              Solana Wallets
            </p>
            {installedSolanaWallets.map((w) => {
              const isThisConnecting = connectingId === w.adapter.name
              return (
                <button
                  key={w.adapter.name}
                  onClick={() => handleSolanaConnect(w.adapter.name)}
                  disabled={isConnecting}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-left",
                    isThisConnecting && "opacity-70"
                  )}
                >
                  <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                    {w.adapter.icon ? (
                      <img
                        src={w.adapter.icon}
                        alt={w.adapter.name}
                        className="h-6 w-6 object-contain"
                      />
                    ) : (
                      <Wallet className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <span className="flex-1 text-sm font-semibold text-foreground">
                    {w.adapter.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Solana</span>
                    {isThisConnecting && (
                      <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Other wallets — WalletConnect — hidden when a saved wallet is available */}
        {!savedWallet && walletConnectConnector && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-2">
              Other Wallets
            </p>
            <button
              onClick={() => handleEvmConnect(walletConnectConnector)}
              disabled={isConnecting}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-left",
                connectingId === walletConnectConnector.id && "opacity-70"
              )}
            >
              <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                {walletConnectConnector.icon ? (
                  <img
                    src={walletConnectConnector.icon}
                    alt={walletConnectConnector.name}
                    className="h-6 w-6 object-contain"
                  />
                ) : (
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <span className="flex-1 text-sm font-semibold text-foreground">
                {walletConnectConnector.name}
              </span>
              {connectingId === walletConnectConnector.id && (
                <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin" />
              )}
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-xs text-destructive px-1">{error}</p>
        )}

        {/* Empty state */}
        {!savedWallet && regularConnectors.length === 0 && installedSolanaWallets.length === 0 && !walletConnectConnector && (
          isDetecting ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-full h-14 rounded-lg bg-secondary/50 animate-pulse" />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">
              No wallets detected. Please install a browser wallet extension.
            </p>
          )
        )}
      </div>
    </div>
  )
}
