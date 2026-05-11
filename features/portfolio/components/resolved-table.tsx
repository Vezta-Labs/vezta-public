"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { Loader2, TrendingUp } from "lucide-react"
import { SharePnlButton } from "@/components/pnl-card/share-pnl-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn, formatPnlPercent, formatPrice } from "@/lib/utils"

import type { ResolvedPosition } from "@/lib/types/portfolio"
import { useGetResolved } from "@/lib/api/gen/hooks/portfolioController"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
import { useAuth } from "@/providers/auth-provider"

function normalizeResolution(raw: string | undefined): ResolvedPosition["resolution"] {
  if (raw === "yes" || raw === "no" || raw === "pending") return raw
  return "pending"
}

/** Settlement price (USD) for the held outcome after resolution; null if still pending. */
function settlementPriceUsd(position: ResolvedPosition): number | null {
  const { resolution, side } = position
  if (resolution !== "yes" && resolution !== "no") return null
  return side === resolution ? 1 : 0
}

function isPolymarketVenue(source: ResolvedPosition["source"]): boolean {
  return source === "polymarket"
}

export function ResolvedTable({ onClaimClick }: { onClaimClick?: (position: ResolvedPosition) => void }) {
  const { user } = useAuth()
  const shareCardDefaultNickname = user?.displayName?.trim() || undefined
  const { data: resolvedData, isLoading } = useGetResolved()
  const resolved: ResolvedPosition[] =
    resolvedData?.positions?.map((p) => ({
      id: p.id,
      marketId: p.marketId,
      marketTitle: p.marketTitle,
      marketImageUrl: p.marketImageUrl,
      marketSlug: p.marketSlug,
      side: p.side,
      shares: p.shares,
      entryPrice: p.entryPrice,
      resolution: normalizeResolution(p.resolution),
      payout: p.payout,
      realizedPnl: p.realizedPnl,
      realizedPnlPercent: p.realizedPnlPercent,
      source: (p.source as ResolvedPosition["source"]) ?? "polymarket",
      chain: p.chain as ResolvedPosition["chain"],
      resolvedAt: p.resolvedAt,
      claimed: p.claimed,
      closeReason: p.closeReason as ResolvedPosition["closeReason"],
    })) ?? []

  return (
    <div className="border border-border rounded-md overflow-hidden overflow-x-auto no-scrollbar">
      <div className="min-w-[800px] md:min-w-0">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-xs text-muted-foreground">Market</TableHead>
              <TableHead className="text-xs text-muted-foreground">Side</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Shares</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Entry Price</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Current Price</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Value</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Realized PnL</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">TP / SL</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : resolved.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground text-sm">
                  No resolved positions
                </TableCell>
              </TableRow>
            ) : (
              resolved.map((pos) => (
                <ResolvedRow
                  key={pos.id}
                  position={pos}
                  onClaimClick={onClaimClick}
                  shareCardDefaultNickname={shareCardDefaultNickname}
                />
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function ResolvedRow({
  position,
  onClaimClick,
  shareCardDefaultNickname,
}: {
  position: ResolvedPosition
  onClaimClick?: (position: ResolvedPosition) => void
  shareCardDefaultNickname?: string
}) {
  const router = useRouter()
  const { visible: balanceVisible } = useBalanceVisibility()
  const pnlPositive = Number(position.realizedPnl) >= 0
  const settled = settlementPriceUsd(position)
  const venuePolymarket = isPolymarketVenue(position.source)

  const handleRowClick = () => {
    if (position.marketSlug) {
      router.push(`/market/${position.marketSlug}`)
    }
  }

  const outcomeBadge = (() => {
    const r = position.resolution
    if (r === "pending") {
      return (
        <Badge
          variant="outline"
          className="text-[10px] font-mono uppercase border-amber-500/30 text-amber-500 bg-amber-500/10"
        >
          PENDING
        </Badge>
      )
    }
    return (
      <Badge
        variant="outline"
        className={cn(
          "text-[10px] font-mono uppercase",
          r === "yes"
            ? "border-success/30 text-success bg-success/10"
            : "border-destructive/30 text-destructive bg-destructive/10",
        )}
      >
        {r.toUpperCase()}
      </Badge>
    )
  })()

  return (
    <TableRow
      className={cn(
        "border-border hover:bg-secondary/50",
        position.marketSlug && "cursor-pointer",
      )}
      onClick={handleRowClick}
    >
      <TableCell>
        <div className="flex items-center gap-2 max-w-[280px]">
          <div className="relative shrink-0">
            {position.marketImageUrl ? (
              <img
                src={position.marketImageUrl}
                alt=""
                className="w-7 h-7 rounded-sm object-cover bg-muted"
              />
            ) : (
              <div className="w-7 h-7 rounded-sm bg-muted border border-border/50" aria-hidden />
            )}
            <div className="absolute -bottom-1 -right-1 flex items-center justify-center">
              {venuePolymarket ? (
                <div className="w-3.5 h-3.5 rounded-[3px] overflow-hidden flex items-center justify-center">
                  <Image
                    src="/polymarket/logos/icon-blue.svg"
                    alt="Polymarket"
                    width={14}
                    height={14}
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-3.5 h-3.5 rounded-[3px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
                    alt="Kalshi"
                    width={9}
                    height={6}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-sm truncate">{position.marketTitle}</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge
            variant="outline"
            className={cn(
              "text-xs font-mono uppercase",
              position.side === "yes"
                ? "border-success/30 text-success bg-success/10"
                : "border-destructive/30 text-destructive bg-destructive/10",
            )}
          >
            {position.side}
          </Badge>
          {outcomeBadge}
        </div>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {position.shares.toLocaleString()}
      </TableCell>
      <TableCell className="text-right font-mono text-sm">{formatPrice(position.entryPrice)}</TableCell>
      <TableCell className="text-right font-mono text-sm">
        {settled === null ? (
          <span className="text-muted-foreground">&mdash;</span>
        ) : (
          formatPrice(settled)
        )}
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {balanceVisible ? `$${position.payout.toLocaleString()}` : HIDDEN_VALUE}
      </TableCell>
      <TableCell className="text-right">
        {balanceVisible ? (
          <>
            <div className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>
              {pnlPositive ? "+" : "-"}${Math.abs(Number(position.realizedPnl)).toLocaleString()}
            </div>
            <div className={cn("font-mono text-xs", pnlPositive ? "text-success" : "text-destructive")}>
              {formatPnlPercent(Number(position.realizedPnlPercent))}
            </div>
          </>
        ) : (
          <span className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>
            {HIDDEN_VALUE}
          </span>
        )}
      </TableCell>
      <TableCell className="text-right">
        <span className="text-xs text-muted-foreground">&mdash;</span>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {position.claimed ? (
            <Button size="sm" disabled variant="outline" className="h-7 text-xs border-border px-2">
              Claimed
            </Button>
          ) : settled === 0 ? (
            <Button size="sm" disabled variant="outline" className="h-7 text-xs border-border px-2 opacity-50">
              Lost
            </Button>
          ) : settled === null ? (
            <Button size="sm" disabled variant="outline" className="h-7 text-xs border-border px-2 opacity-50">
              Pending
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs border-border px-2"
              onClick={(e) => {
                e.stopPropagation()
                onClaimClick?.(position)
              }}
            >
              Claim
            </Button>
          )}
          <div onClick={(e) => e.stopPropagation()} className="inline-flex">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 w-7 p-0 text-muted-foreground"
              disabled={!position.marketSlug}
              onClick={() => {
                if (position.marketSlug) router.push(`/market/${position.marketSlug}`)
              }}
              aria-label="View chart"
            >
              <TrendingUp className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div onClick={(e) => e.stopPropagation()} className="inline-flex">
            <SharePnlButton
              type="POSITION"
              positionId={position.id}
              marketId={position.marketId}
              defaultNickname={shareCardDefaultNickname}
              className="text-muted-foreground hover:text-foreground"
            />
          </div>
        </div>
      </TableCell>
    </TableRow>
  )
}
