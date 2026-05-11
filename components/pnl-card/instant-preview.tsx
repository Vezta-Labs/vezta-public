"use client"

import { useRef } from "react"
import { Loader2, Maximize2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface InstantPreviewProps {
  blobUrl?: string
  isLoading?: boolean
  staleUrl?: string
  className?: string
}

/**
 * Full-width card preview. Shows the html-to-image PNG snapshot at original
 * 1200×675 aspect, contained within a dark rounded surface. Top-right
 * Maximize button enters native browser fullscreen so the user can inspect
 * the card edge-to-edge before deciding to share.
 */
export function InstantPreview({
  blobUrl,
  isLoading,
  staleUrl,
  className,
}: InstantPreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const showStale = !blobUrl && isLoading && staleUrl

  function handleFullscreen() {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      el.requestFullscreen?.().catch(() => {})
    }
  }

  return (
    <div
      ref={wrapRef}
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0A]",
        className,
      )}
    >
      {blobUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={blobUrl}
          alt="PnL share card preview"
          className="h-full max-h-full w-full object-contain"
        />
      ) : showStale ? (
        <div className="relative flex aspect-[1200/675] w-full items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={staleUrl}
            alt="PnL share card preview"
            className="h-full max-h-full w-full object-contain opacity-40"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0A0A0A]/40">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-[11px] font-medium uppercase tracking-[2px] text-muted-foreground">
              Updating...
            </span>
          </div>
        </div>
      ) : (
        <div className="flex aspect-[1200/675] w-full flex-col items-center justify-center gap-2">
          {isLoading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-[11px] font-medium uppercase tracking-[2px] text-muted-foreground">
                Rendering...
              </span>
            </>
          ) : (
            <span className="text-[11px] font-medium uppercase tracking-[2px] text-muted-foreground">
              No preview
            </span>
          )}
        </div>
      )}

      {/* Fullscreen toggle — only show when there's actually content to view */}
      {(blobUrl || staleUrl) && (
        <button
          type="button"
          onClick={handleFullscreen}
          aria-label="Fullscreen preview"
          title="Fullscreen"
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}
