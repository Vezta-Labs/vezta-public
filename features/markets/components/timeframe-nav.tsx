"use client"

import { createPortal } from "react-dom"
import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown } from "lucide-react"
import type { Market } from "@/lib/types"
import { cn } from "@/lib/utils"

interface TimeframeNavProps {
  /** All markets for the same token + duration type, sorted by closesAt asc */
  siblingMarkets: Market[]
  /** Current market slug */
  currentSlug: string
  /** Duration type for generating expected time slots */
  durationType?: string
  /** Underlying asset (e.g. "BTC") for constructing predicted slugs on future slots */
  underlyingAsset?: string | null
}

type SlotItem = {
  id: string
  market?: Market
  closesAt: string
  isExpected: boolean
  predictedSlug?: string
}

const TRIANGLE_COUNT = 5
const INLINE_FUTURE_COUNT = 3

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function OutcomeTriangle({ slot, onClick }: { slot: SlotItem; onClick: () => void }) {
  const resolution = slot.market?.resolution
  if (!resolution || resolution === "void") return null
  const isUp = resolution === "yes"
  return (
    <button
      onClick={onClick}
      title={`${formatTime(slot.closesAt)} · ${formatDate(slot.closesAt)} — ${isUp ? "Up" : "Down"}`}
      className="shrink-0 text-[13px] leading-none hover:opacity-70 transition-opacity cursor-pointer px-0.5"
      style={{ color: isUp ? "#22C55E" : "#EF4444" }}
    >
      {isUp ? "△" : "▽"}
    </button>
  )
}

function SlotDropdown({
  label,
  items,
  open,
  setOpen,
  onSelect,
  align,
}: {
  label: string
  items: SlotItem[]
  open: boolean
  setOpen: (v: boolean) => void
  onSelect: (slug: string) => void
  align: "left" | "right"
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState<{ top: number; left?: number; right?: number } | null>(null)

  // Compute fixed position from trigger button so the portal escapes any stacking context
  useEffect(() => {
    if (!open || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    setCoords(
      align === "right"
        ? { top: rect.bottom + 4, right: window.innerWidth - rect.right }
        : { top: rect.bottom + 4, left: rect.left },
    )
  }, [open, align])

  // Close when clicking outside both the trigger and the portal dropdown
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        !buttonRef.current?.contains(e.target as Node) &&
        !dropdownRef.current?.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open, setOpen])

  if (items.length === 0) return null

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        className="shrink-0 flex items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground rounded hover:bg-secondary transition-colors"
      >
        {label}
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && coords &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: "fixed",
              top: coords.top,
              ...(coords.left !== undefined ? { left: coords.left } : {}),
              ...(coords.right !== undefined ? { right: coords.right } : {}),
              zIndex: 9999,
            }}
            className="min-w-[148px] rounded bg-popover border border-border shadow-md py-1"
          >
            {items.map((s) => {
              const slug = s.market?.slug ?? s.predictedSlug
              if (!slug) return null
              return (
                <button
                  key={s.id}
                  onClick={() => { onSelect(slug); setOpen(false) }}
                  className="w-full flex items-center justify-between gap-4 px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <span>{formatTime(s.closesAt)}</span>
                  <span className="text-muted-foreground/50">{formatDate(s.closesAt)}</span>
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </>
  )
}

export function TimeframeNav({ siblingMarkets, currentSlug, durationType, underlyingAsset }: TimeframeNavProps) {
  const router = useRouter()
  const [pastOpen, setPastOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  const now = Date.now()
  const nowMinute = Math.floor(now / 60000)

  const mergedSlots = useMemo<SlotItem[]>(() => {
    const currentMs = nowMinute * 60000
    const intervalMs = durationType === "SHORT_15M" ? 15 * 60 * 1000 : 5 * 60 * 1000

    const expectedSlots: { closesAt: string }[] = []
    const slotStart = Math.floor((currentMs - 2 * 60 * 60 * 1000) / intervalMs) * intervalMs + intervalMs
    const slotEnd = currentMs + 30 * 60 * 1000
    for (let t = slotStart; t <= slotEnd; t += intervalMs) {
      expectedSlots.push({ closesAt: new Date(t).toISOString() })
    }

    return expectedSlots.map((slot, index) => {
      const slotTime = new Date(slot.closesAt).getTime()
      const match = siblingMarkets.find(
        (m) => Math.abs(new Date(m.closesAt).getTime() - slotTime) < 60000,
      )
      if (match) {
        return { id: match.slug, market: match, closesAt: match.closesAt, isExpected: false }
      }

      const isFuture = slotTime > nowMinute * 60000
      const canPredict = isFuture && !!underlyingAsset
      const predictedSlug = canPredict
        ? `${underlyingAsset!.toLowerCase()}-updown-${durationType === "SHORT_15M" ? "15m" : "5m"}-${Math.floor(slotTime / 1000)}`
        : undefined

      return {
        id: predictedSlug ?? `expected-${index}-${slot.closesAt}`,
        closesAt: slot.closesAt,
        isExpected: true,
        predictedSlug,
      }
    })
  }, [siblingMarkets, durationType, nowMinute, underlyingAsset])

  if (mergedSlots.length === 0) return null

  // Locate the current slot; fall back to the slot closest to now
  let currentIdx = mergedSlots.findIndex((s) => s.market?.slug === currentSlug)
  if (currentIdx === -1) {
    let bestDelta = Infinity
    mergedSlots.forEach((s, i) => {
      const delta = Math.abs(new Date(s.closesAt).getTime() - now)
      if (delta < bestDelta) { bestDelta = delta; currentIdx = i }
    })
  }

  // Partition into five regions
  const triangleStart = Math.max(0, currentIdx - TRIANGLE_COUNT)
  const pastDropdown = mergedSlots.slice(0, triangleStart)
  const triangleWindow = mergedSlots.slice(triangleStart, currentIdx)
  const currentSlot = mergedSlots[currentIdx]
  const inlineFuture = mergedSlots.slice(currentIdx + 1, currentIdx + 1 + INLINE_FUTURE_COUNT)
  const moreDropdown = mergedSlots.slice(currentIdx + 1 + INLINE_FUTURE_COUNT)

  // First real market closing in the future gets the live dot
  const liveSlotId = mergedSlots.find((s) => !!s.market && new Date(s.closesAt).getTime() > now)?.id ?? null
  const currentIsLive = currentSlot?.id === liveSlotId

  const navigate = (slot: SlotItem) => {
    const slug = slot.market?.slug ?? slot.predictedSlug
    if (slug) router.push(`/market/${slug}`)
  }

  return (
    <div className="flex items-center gap-1 min-w-0 flex-1">
      {/* Past dropdown — collapsed history (most recent first) */}
      <SlotDropdown
        label="Past"
        items={[...pastDropdown].reverse()}
        open={pastOpen}
        setOpen={setPastOpen}
        onSelect={(slug) => router.push(`/market/${slug}`)}
        align="left"
      />

      {/* Outcome triangles for the recent resolved window */}
      {triangleWindow.map((slot) => (
        <OutcomeTriangle key={slot.id} slot={slot} onClick={() => navigate(slot)} />
      ))}

      {/* Active slot — shows live dot when this market is currently live */}
      {currentSlot && (
        <button className="shrink-0 px-2.5 py-1 rounded text-[11px] font-medium bg-primary text-primary-foreground flex items-center gap-1.5">
          {currentIsLive && (
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary-foreground" />
            </span>
          )}
          {formatTime(currentSlot.closesAt)}
        </button>
      )}

      {/* Inline future slots */}
      {inlineFuture.map((slot) => {
        const isLive = slot.id === liveSlotId
        const canNavigate = !!slot.market?.slug || !!slot.predictedSlug
        return (
          <button
            key={slot.id}
            disabled={!canNavigate}
            onClick={() => navigate(slot)}
            className={cn(
              "shrink-0 px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors",
              canNavigate
                ? "text-muted-foreground hover:text-foreground hover:bg-secondary"
                : "text-muted-foreground/30 cursor-not-allowed",
            )}
          >
            {isLive && (
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-destructive" />
              </span>
            )}
            {formatTime(slot.closesAt)}
          </button>
        )
      })}

      {/* More dropdown — far-future slots */}
      <SlotDropdown
        label="More"
        items={moreDropdown}
        open={moreOpen}
        setOpen={setMoreOpen}
        onSelect={(slug) => router.push(`/market/${slug}`)}
        align="right"
      />
    </div>
  )
}
