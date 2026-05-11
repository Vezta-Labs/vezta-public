"use client"

import { useState } from "react"
import { ArrowLeft, X, ChevronUp, ChevronDown, Copy, Check } from "lucide-react"
import { shortenAddress } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { CHAIN_META } from "@/lib/lifi/constants"
import type { TokenWithBalance, ConnectedWalletInfo } from "@/hooks/use-lifi-deposit"

function TokenIcon({ token }: { token: TokenWithBalance }) {
  const [logoFailed, setLogoFailed] = useState(false)
  const [chainIconFailed, setChainIconFailed] = useState(false)
  const chainMeta = CHAIN_META[token.chainId]

  return (
    <div className="relative h-9 w-9 shrink-0">
      <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
        {token.logoURI && !logoFailed ? (
          <img
            src={token.logoURI}
            alt={token.symbol}
            className="h-9 w-9 object-cover"
            onError={() => setLogoFailed(true)}
          />
        ) : (
          <span className="text-sm font-bold text-muted-foreground">
            {token.symbol.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      {chainMeta?.icon && !chainIconFailed && (
        <img
          src={chainMeta.icon}
          alt={token.chainName}
          className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-card bg-card"
          onError={() => setChainIconFailed(true)}
        />
      )}
    </div>
  )
}

function TokenRow({ token, onSelectToken }: { token: TokenWithBalance; onSelectToken: (t: TokenWithBalance) => void }) {
  return (
    <button
      onClick={() => onSelectToken(token)}
      className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-secondary/50 transition-colors text-left"
    >
      <TokenIcon token={token} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-foreground truncate">{token.name}</p>
        <p className="text-xs text-muted-foreground truncate">
          {token.formattedAmount} {token.symbol} available
        </p>
      </div>
      <div className="shrink-0 text-right">
        <span className="text-sm font-semibold font-mono text-foreground">
          ${token.usdValue.toFixed(2)}
        </span>
      </div>
    </button>
  )
}

const DEFAULT_VISIBLE = 8

interface ChooseTokenStepProps {
  tokens: TokenWithBalance[]
  isLoading: boolean
  error: string | null
  connectedWallet: ConnectedWalletInfo | null
  onSelectToken: (token: TokenWithBalance) => void
  onRetry: () => void
  onBack: () => void
  onClose: () => void
}

export function ChooseTokenStep({
  tokens,
  isLoading,
  error,
  connectedWallet,
  onSelectToken,
  onRetry,
  onBack,
  onClose,
}: ChooseTokenStepProps) {
  const [showAll, setShowAll] = useState(false)
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    if (!connectedWallet) return
    navigator.clipboard.writeText(connectedWallet.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const visibleTokens = showAll ? tokens : tokens.slice(0, DEFAULT_VISIBLE)
  const hasMore = tokens.length > DEFAULT_VISIBLE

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
          <span className="text-lg font-bold font-display">Deposit token</span>
        </div>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="px-6 pt-4 pb-2">
        <p className="text-xs text-muted-foreground">
          Choose a token — we will handle the conversion
        </p>
      </div>

      {/* Token list */}
      <div className="px-6 py-2 space-y-0.5 min-h-[200px]">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-3.5 w-14" />
            </div>
          ))
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <p className="text-sm text-destructive text-center">{error}</p>
            <button
              onClick={onRetry}
              className="text-xs font-bold text-primary hover:text-primary/80 transition-colors"
            >
              Try again
            </button>
          </div>
        ) : tokens.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">No tokens found in this wallet</p>
          </div>
        ) : (
          visibleTokens.map((token) => (
            <TokenRow
              key={`${token.chainId}-${token.address}`}
              token={token}
              onSelectToken={onSelectToken}
            />
          ))
        )}
      </div>

      {/* Show more / less toggle */}
      {hasMore && !isLoading && tokens.length > 0 && (
        <div className="px-6 pb-2">
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            {showAll ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show fewer options
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Show {tokens.length - DEFAULT_VISIBLE} more options
              </>
            )}
          </button>
        </div>
      )}

      {/* Footer: connected wallet */}
      {connectedWallet && (
        <div className="px-6 pb-5 pt-2 border-t border-border mt-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Paying from</span>
            <span className="text-xs font-mono font-semibold text-foreground">
              {shortenAddress(connectedWallet.address)}
            </span>
            <button
              onClick={handleCopy}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {copied ? (
                <Check className="h-3 w-3 text-primary" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
