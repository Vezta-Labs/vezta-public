"use client"

import Image from "next/image"
import { ArrowDownToLine, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"

interface ConnectionsTableProps {
  onDepositClick: () => void
}

export function ConnectionsTable({ onDepositClick }: ConnectionsTableProps) {
  const { data: walletsData } = useGetSubWallets()

  const polygon = walletsData?.polygon
  const solana = walletsData?.solana

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-foreground">Trading Sub-Wallets</h3>
          <p className="text-xs text-muted-foreground">Managed by Vezta</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <SubWalletCard
          chain="polygon"
          label="Polygon"
          sourceLabel="Polymarket"
          sourceBg="rgba(130, 71, 229, 0.15)"
          sourceColor="#8247E5"
          address={polygon?.address}
          depositAddress={polygon?.depositAddress}
          usdcBalance={polygon?.balance?.usdc}
          positions={polygon?.balance?.positions}
          deployed={polygon?.deployed}
          approvalsSet={polygon?.approvalsSet}
          onDepositClick={onDepositClick}
        />
        <SubWalletCard
          chain="solana"
          label="Solana"
          sourceLabel="Kalshi"
          sourceBg="rgba(20, 241, 149, 0.12)"
          sourceColor="#14F195"
          address={solana?.address}
          depositAddress={solana?.depositAddress}
          usdcBalance={solana?.balance?.usdc}
          positions={solana?.balance?.positions}
          deployed={solana?.deployed}
          approvalsSet={undefined}
          onDepositClick={onDepositClick}
        />
      </div>
    </div>
  )
}

function SubWalletCard({
  chain,
  label,
  sourceLabel,
  sourceBg,
  sourceColor,
  address,
  depositAddress,
  usdcBalance,
  positions,
  deployed,
  approvalsSet,
  onDepositClick,
}: {
  chain: string
  label: string
  sourceLabel: string
  sourceBg: string
  sourceColor: string
  address?: string
  depositAddress?: string
  usdcBalance?: string
  positions?: number
  deployed?: boolean
  approvalsSet?: boolean
  onDepositClick: () => void
}) {
  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
  }

  const positionCount = positions ?? 0

  return (
    <div className="group relative bg-card border border-border rounded-md p-5 transition-colors hover:border-border/70">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <Image
              src={`/${chain}/logo.svg`}
              alt={label}
              width={40}
              height={40}
              className="h-10 w-10 rounded-lg"
            />
            {deployed && (
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-card" />
            )}
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{label}</span>
              <span
                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                style={{ backgroundColor: sourceBg, color: sourceColor }}
              >
                {sourceLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-medium">
              {deployed ? (
                <span className="text-success">
                  {chain === "polygon" ? "Deployed" : "Active"}
                </span>
              ) : (
                <span className="text-muted-foreground">Not deployed</span>
              )}
              {chain === "polygon" && approvalsSet && (
                <>
                  <span className="text-muted-foreground/40">·</span>
                  <span className="text-primary">Approvals Set</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Balance</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-foreground tabular-nums">
                ${usdcBalance ?? "0.00"}
              </span>
              <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                USDC
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Positions</span>
            <span className="text-base font-bold font-mono text-foreground tabular-nums">
              {positionCount}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 pt-3 border-t border-border/60">
          <AddressRow label="Wallet" address={address} onCopy={copyToClipboard} />
          {depositAddress && depositAddress !== address && (
            <AddressRow label="Deposit" address={depositAddress} onCopy={copyToClipboard} />
          )}
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={onDepositClick}
          className="w-full h-9 gap-1.5 border border-border hover:bg-primary hover:text-primary-foreground hover:border-primary"
        >
          <ArrowDownToLine className="h-3.5 w-3.5" />
          <span className="text-xs font-semibold">Deposit</span>
        </Button>
      </div>
    </div>
  )
}

function AddressRow({
  label,
  address,
  onCopy,
}: {
  label: string
  address?: string
  onCopy: (text: string) => void
}) {
  if (!address) return null

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      <button
        onClick={() => onCopy(address)}
        className="group/addr flex items-center gap-1.5 cursor-pointer"
      >
        <span className="text-[11px] font-mono text-muted-foreground/80 group-hover/addr:text-foreground transition-colors">
          {address.slice(0, 6)}...{address.slice(-4)}
        </span>
        <Copy className="h-3 w-3 text-muted-foreground/40 group-hover/addr:text-muted-foreground transition-colors" />
      </button>
    </div>
  )
}
