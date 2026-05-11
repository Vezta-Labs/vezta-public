"use client"

import { useState } from "react"
import Image from "next/image"
import { X, TrendingUp, Loader2 } from "lucide-react"
import { SharePnlButton } from "@/components/pnl-card/share-pnl-button"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn, formatPnlPercent, formatPrice } from "@/lib/utils"

import { TickFlash } from "@/components/ui/tick-flash"
import { useSimulatedUpdates } from "@/hooks/use-simulated-updates"
import type { Position } from "@/lib/types/portfolio"
import { useGetPositions, useSetPositionTpSl } from "@/lib/api/gen/hooks/portfolioController"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "@/lib/toast"
import { useRouter } from "next/navigation"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
import { ClosePositionModal } from "@/features/overlays/components/close-position-modal"
import { useAuth } from "@/providers/auth-provider"

export function PositionsTable() {
  const { user } = useAuth()
  const shareCardDefaultNickname = user?.displayName?.trim() || undefined
  const { data: positionsData, isLoading } = useGetPositions()
  const [closeTarget, setCloseTarget] = useState<Position | null>(null)
  const positions: Position[] = positionsData?.positions?.map((p) => ({
    id: p.id,
    marketId: p.marketId,
    marketTitle: p.marketTitle,
    marketImageUrl: p.marketImageUrl,
    marketSlug: p.marketSlug,
    source: p.source as 'polymarket' | 'kalshi',
    chain: p.chain as 'polygon' | 'solana',
    side: p.side,
    status: (p as any).status as Position['status'] ?? 'open',
    shares: p.shares,
    availableToCloseShares: (p as any).availableToCloseShares ?? p.shares,
    sharesMismatch: Boolean((p as any).sharesMismatch),
    entryPrice: p.entryPrice,
    currentPrice: p.currentPrice,
    value: p.value,
    unrealizedPnl: p.unrealizedPnl,
    unrealizedPnlPercent: p.unrealizedPnlPercent,
    createdAt: p.createdAt,
    takeProfitPrice: (p.takeProfitPrice as number | null) ?? null,
    stopLossPrice: (p.stopLossPrice as number | null) ?? null,
    marketStatus: (p as any).marketStatus,
    marketResolution: (p as any).marketResolution ?? null,
    entryPriceUnknown: Boolean((p as any).entryPriceUnknown),
  })) ?? []

  return (
    <>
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
                <TableHead className="text-xs text-muted-foreground text-right">Unrealized PnL</TableHead>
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
              ) : positions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground text-sm">
                    No open positions
                  </TableCell>
                </TableRow>
              ) : (
                positions.map((pos) => (
                  <PositionRow
                    key={pos.id}
                    position={pos}
                    onClose={setCloseTarget}
                    shareCardDefaultNickname={shareCardDefaultNickname}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <ClosePositionModal
        open={!!closeTarget}
        onOpenChange={(open) => { if (!open) setCloseTarget(null) }}
        position={closeTarget}
      />
    </>
  )
}

function PositionRow({
  position,
  onClose,
  shareCardDefaultNickname,
}: {
  position: Position
  onClose: (position: Position) => void
  shareCardDefaultNickname?: string
}) {
  const router = useRouter()
  const { visible: balanceVisible } = useBalanceVisibility()

  const handleRowClick = () => {
    if (position.marketSlug) {
      router.push(`/market/${position.marketSlug}`)
    }
  }

  const live = useSimulatedUpdates(
    { currentPrice: position.currentPrice, value: position.value, unrealizedPnl: position.unrealizedPnl, unrealizedPnlPercent: position.unrealizedPnlPercent },
    ['currentPrice', 'value', 'unrealizedPnl', 'unrealizedPnlPercent'],
    4000,
    2
  )
  const pnlPositive = Number(position.unrealizedPnl) >= 0
  const displayedShares = position.availableToCloseShares ?? position.shares

  const hasTP = position.takeProfitPrice != null
  const hasSL = position.stopLossPrice != null

  return (
    <TableRow
      className="border-border hover:bg-secondary/50 cursor-pointer"
      onClick={handleRowClick}
    >
      <TableCell>
        <div className="flex items-center gap-2 max-w-[280px]">
          <div className="relative shrink-0">
            <img
              src={position.marketImageUrl}
              alt=""
              className="w-7 h-7 rounded-sm object-cover"
            />
            <div className="absolute -bottom-1 -right-1 flex items-center justify-center">
              {position.source === 'polymarket' ? (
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
        <div className="flex items-center gap-1.5">
          <Badge
            variant="outline"
            className={cn(
              "text-xs font-mono uppercase",
              position.side === "yes"
                ? "border-success/30 text-success bg-success/10"
                : "border-destructive/30 text-destructive bg-destructive/10"
            )}
          >
            {position.side}
          </Badge>
          {position.marketStatus === 'RESOLVED' && position.source !== 'dflow' && (
            <Badge variant="outline" className="text-[10px] font-mono uppercase border-muted-foreground/30 text-muted-foreground bg-muted-foreground/10">
              Resolved
            </Badge>
          )}
          {position.status === 'closing' && (
            <Badge variant="outline" className="text-[10px] font-mono uppercase border-amber-500/30 text-amber-500 bg-amber-500/10">
              Closing
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {displayedShares.toLocaleString()}
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {position.entryPriceUnknown ? (
          <span
            className="text-muted-foreground"
            title="Discovered on-chain — entry price not recorded"
          >
            &mdash;
          </span>
        ) : (
          formatPrice(position.entryPrice)
        )}
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        <TickFlash value={live.currentPrice}>
          {formatPrice(position.currentPrice)}
        </TickFlash>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {balanceVisible ? (
          <TickFlash value={live.value}>
            ${position.value.toLocaleString()}
          </TickFlash>
        ) : HIDDEN_VALUE}
      </TableCell>
      <TableCell className="text-right">
        {position.entryPriceUnknown ? (
          <span
            className="font-mono text-sm text-muted-foreground"
            title="Discovered on-chain — entry price not recorded"
          >
            &mdash;
          </span>
        ) : balanceVisible ? (
          <TickFlash value={live.unrealizedPnl}>
            <div className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>
              {pnlPositive ? "+" : "-"}${Math.abs(Number(position.unrealizedPnl)).toLocaleString()}
            </div>
            <div className={cn("font-mono text-xs", pnlPositive ? "text-success" : "text-destructive")}>
              {formatPnlPercent(Number(position.unrealizedPnlPercent))}
            </div>
          </TickFlash>
        ) : (
          <span className={cn("font-mono text-sm", pnlPositive ? "text-success" : "text-destructive")}>{HIDDEN_VALUE}</span>
        )}
      </TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        {hasTP || hasSL ? (
          <div className="flex flex-col items-end gap-0.5">
            {hasTP && (
              <span className="text-[11px] font-mono text-success">
                TP {formatPrice(position.takeProfitPrice!)}
              </span>
            )}
            {hasSL && (
              <span className="text-[11px] font-mono text-destructive">
                SL {formatPrice(position.stopLossPrice!)}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">&mdash;</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {position.status !== 'closing' && (position.marketStatus !== 'RESOLVED' || position.source === 'dflow') && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs border-border px-2"
              onClick={(e) => { e.stopPropagation(); onClose(position) }}
            >
              <X className="h-3 w-3 mr-1" />
              Close
            </Button>
          )}
          <TpSlEditButton position={position} />
          <SharePnlButton
            type="POSITION"
            positionId={position.id}
            marketId={position.marketId}
            defaultNickname={shareCardDefaultNickname}
            className="text-muted-foreground hover:text-foreground"
          />
        </div>
      </TableCell>
    </TableRow>
  )
}

function TpSlEditButton({ position }: { position: Position }) {
  const queryClient = useQueryClient()
  const { mutateAsync: setTpSl, isPending } = useSetPositionTpSl()
  const [open, setOpen] = useState(false)

  const currentCents = Math.round(position.currentPrice * 100)
  const [tpCents, setTpCents] = useState(
    position.takeProfitPrice != null ? Math.round(position.takeProfitPrice * 100) : Math.min(99, currentCents + 17)
  )
  const [slCents, setSlCents] = useState(
    position.stopLossPrice != null ? Math.round(position.stopLossPrice * 100) : Math.max(1, currentCents - 33)
  )

  const handleSave = async () => {
    try {
      await setTpSl({
        id: position.id,
        data: {
          takeProfit: tpCents / 100,
          stopLoss: slCents / 100,
        },
      })
      toast.success('TP/SL updated')
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/positions' }] })
      setOpen(false)
    } catch {
      toast.error('Failed to update TP/SL')
    }
  }

  const handleClear = async () => {
    try {
      await setTpSl({
        id: position.id,
        data: {
          takeProfit: undefined,
          stopLoss: undefined,
        },
      })
      toast.success('TP/SL cleared')
      queryClient.invalidateQueries({ queryKey: [{ url: '/api/v1/portfolio/positions' }] })
      setOpen(false)
    } catch {
      toast.error('Failed to clear TP/SL')
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()} className="inline-flex">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0 text-muted-foreground"
          >
            <TrendingUp className="h-3.5 w-3.5" />
          </Button>
        </PopoverTrigger>
      <PopoverContent className="w-64 p-3 space-y-3" align="end" onClick={(e) => e.stopPropagation()}>
        <span className="text-sm font-semibold font-display block">TP / SL</span>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-8">TP</span>
            <div className="flex-1 flex items-center px-2 py-1.5 rounded bg-success/[0.13] border border-success/30">
              <input
                type="number"
                min={1}
                max={99}
                value={tpCents}
                onChange={(e) => {
                  const v = parseInt(e.target.value)
                  if (!isNaN(v) && v >= 1 && v <= 99) setTpCents(v)
                }}
                className="w-full bg-transparent text-xs font-mono outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-xs text-muted-foreground">&cent;</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-8">SL</span>
            <div className="flex-1 flex items-center px-2 py-1.5 rounded bg-destructive/[0.13] border border-destructive/30">
              <input
                type="number"
                min={1}
                max={99}
                value={slCents}
                onChange={(e) => {
                  const v = parseInt(e.target.value)
                  if (!isNaN(v) && v >= 1 && v <= 99) setSlCents(v)
                }}
                className="w-full bg-transparent text-xs font-mono outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="text-xs text-muted-foreground">&cent;</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            className="flex-1 h-7 text-xs bg-primary text-black hover:bg-primary/90"
            onClick={handleSave}
            disabled={isPending}
          >
            {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-border"
            onClick={handleClear}
            disabled={isPending}
          >
            Clear
          </Button>
        </div>
      </PopoverContent>
      </Popover>
    </div>
  )
}
