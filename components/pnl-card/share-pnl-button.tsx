"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Share2 } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { PnlCardTimeframe } from "@/lib/api/pnl-card-types"
import type { PnlCardType } from "@/lib/share-card/variants"
import type { GetShareCardDataQueryParams } from "@/lib/api/gen/models/GetShareCardData"
import type { TraderProfileResponseDto } from "@/lib/api/gen/models/TraderProfileResponseDto"
import { getShareCardDataQueryOptions } from "@/lib/api/gen/hooks/shareCardController/useGetShareCardData"
import { PnlCardModalV2 } from "./pnl-card-modal.v2"

type V2Timeframe = "1D" | "7D" | "30D" | "ALL"

function normalizeTimeframe(tf: PnlCardTimeframe | undefined): V2Timeframe | undefined {
  if (!tf) return undefined
  if (tf === "1D" || tf === "7D" || tf === "30D" || tf === "ALL") return tf
  return undefined
}

interface BaseProps {
  /** Wallet or profile context for `/share-card/data`. */
  subjectAddress?: string
  /**
   * Polymarket chart row already fetched for `timeframe` — avoids an extra
   * `/share-card/data` round-trip until the user picks another range in the modal.
   */
  traderProfileForShareSeed?: TraderProfileResponseDto | null
  /** Kalshi social handle — enables TRADER/POSITION share for Kalshi profiles. */
  kalshiNickname?: string
  positionId?: string
  marketId?: string
  timeframe?: PnlCardTimeframe
  size?: "sm" | "default" | "icon"
  variant?: "outline" | "ghost" | "default"
  className?: string
  label?: string
  iconOnly?: boolean
  /** Prefills the card footer nickname field */
  defaultNickname?: string
}

function buildShareCardParams(
  type: GetShareCardDataQueryParams["type"],
  opts: {
    subjectAddress?: string
    kalshiNickname?: string
    positionId?: string
    marketId?: string
    timeframe?: PnlCardTimeframe
  },
): GetShareCardDataQueryParams {
  const nick = opts.kalshiNickname?.trim()
  return {
    type,
    timeframe: normalizeTimeframe(opts.timeframe ?? "7D") ?? "7D",
    ...(opts.positionId ? { positionId: opts.positionId } : {}),
    ...(opts.marketId ? { marketId: opts.marketId } : {}),
    ...(nick ? { kalshiNickname: nick } : {}),
    ...(!nick && opts.subjectAddress ? { subjectAddress: opts.subjectAddress } : {}),
  }
}

function usePrefetchOnHover() {
  const queryClient = useQueryClient()
  const prefetchedRef = useRef(false)

  const prefetch = useCallback(
    (params: GetShareCardDataQueryParams) => {
      if (prefetchedRef.current) return
      prefetchedRef.current = true
      queryClient.prefetchQuery(getShareCardDataQueryOptions(params))
    },
    [queryClient],
  )

  const reset = useCallback(() => {
    prefetchedRef.current = false
  }, [])

  return { prefetch, reset }
}

/** Opens the Share PnL card modal (trader profile / portfolio header). */
export function ShareTraderButton({
  subjectAddress,
  kalshiNickname,
  timeframe,
  traderProfileForShareSeed,
  defaultNickname,
  size = "sm",
  variant = "outline",
  className,
  label = "Share",
  iconOnly = false,
}: BaseProps) {
  const [open, setOpen] = useState(false)
  const { prefetch, reset } = usePrefetchOnHover()

  useEffect(() => {
    reset()
  }, [timeframe, subjectAddress, kalshiNickname, traderProfileForShareSeed, defaultNickname, reset])

  const prefetchTrader = useCallback(() => {
    const seed = traderProfileForShareSeed
    const seedOk =
      seed &&
      ((seed.pnlChart?.length ?? 0) >= 2 || Number.isFinite(seed.pnl))
    if (seedOk) return
    prefetch(
      buildShareCardParams("TRADER", { subjectAddress, kalshiNickname, timeframe }),
    )
  }, [prefetch, subjectAddress, kalshiNickname, timeframe, traderProfileForShareSeed])

  return (
    <>
      <div onClick={(e) => e.stopPropagation()} className="inline-flex">
        <Button
          type="button"
          size={size}
          variant={variant}
          className={cn("gap-1.5 font-semibold", iconOnly && "p-2", className)}
          onMouseEnter={prefetchTrader}
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
          }}
        >
          <Share2 className={cn(iconOnly ? "h-4 w-4" : "h-3.5 w-3.5")} />
          {!iconOnly && <span>{label}</span>}
        </Button>
      </div>

      {open && (
        <PnlCardModalV2
          open={open}
          onOpenChange={setOpen}
          initial={{
            type: "TRADER",
            subjectAddress,
            kalshiNickname,
            timeframe: normalizeTimeframe(timeframe ?? "7D"),
            traderProfileSeed: traderProfileForShareSeed ?? undefined,
            defaultNickname: defaultNickname?.trim() || undefined,
          }}
        />
      )}
    </>
  )
}

interface SingleShareProps extends Omit<BaseProps, "label" | "iconOnly"> {
  type: PnlCardType
  iconOnly?: boolean
  label?: string
  title?: string
}

/**
 * Single-variant Share trigger. Use for position rows and the per-market panel.
 */
export function SharePnlButton({
  type,
  subjectAddress,
  kalshiNickname,
  positionId,
  marketId,
  timeframe,
  defaultNickname,
  size = "sm",
  variant = "ghost",
  className,
  iconOnly = true,
  label,
  title,
}: SingleShareProps) {
  const [open, setOpen] = useState(false)
  const { prefetch, reset } = usePrefetchOnHover()

  useEffect(() => {
    reset()
  }, [type, timeframe, subjectAddress, kalshiNickname, positionId, marketId, defaultNickname, reset])

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        onMouseEnter={() => {
          prefetch(
            buildShareCardParams(type, {
              subjectAddress,
              kalshiNickname,
              positionId,
              marketId,
              timeframe,
            }),
          )
        }}
        className={cn(
          "gap-1.5 font-semibold",
          iconOnly && size !== "icon" && "h-7 w-7 p-0",
          className,
        )}
        aria-label={label ?? "Share"}
      >
        <Share2 className="h-3.5 w-3.5" />
        {!iconOnly && label && <span>{label}</span>}
      </Button>

      {open && (
        <PnlCardModalV2
          open={open}
          onOpenChange={setOpen}
          initial={{
            type,
            positionId,
            marketId,
            subjectAddress,
            kalshiNickname,
            timeframe: normalizeTimeframe(timeframe),
            defaultNickname: defaultNickname?.trim() || undefined,
          }}
          title={title}
        />
      )}
    </>
  )
}
