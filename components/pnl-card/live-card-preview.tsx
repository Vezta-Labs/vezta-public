"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { Maximize2, Volume2, VolumeX } from "lucide-react"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { MetricVariant } from "@/lib/share-card/variants"
import { PnlCardTemplateV2 } from "./template/pnl-card-template-v2"
import { CardBackground, type BgVariant } from "./template/card-background"
import { HeaderBar } from "./template/header-bar"

interface LiveCardPreviewProps {
  payload: ShareCardDataResponseDto | undefined
  variant: MetricVariant | undefined
  templateId: BgVariant
  format: "image" | "video"
  timeframe?: string
  className?: string
  customBgUrl?: string
  /** User-typed nickname. Empty → user pill hidden. Overrides whatever
   *  `payload.callerHandle` would default to. */
  nicknameOverride?: string
  /** Toggle the left-side vignette gradient. Defaults to true. */
  fade?: boolean
  /** True while React Query is refetching for a new timeframe (placeholder still shows old payload). */
  awaitingFreshData?: boolean
  /** When true, the wrapper fills the parent's height instead of using aspect-ratio. */
  fillHeight?: boolean
}

const CARD_W = 1200
const CARD_H = 675

/**
 * Single live preview component for both Image and Video formats.
 *
 *   - Bg + chrome structure (header / vignette / darken / glow) render
 *     immediately, even before the share-card data resolves. The user never
 *     stares at a "Rendering…" spinner.
 *   - For `format='video'` the bg is a `<video>` element with mute/fullscreen
 *     overlays.
 *   - When `payload` is missing or `awaitingFreshData` (timeframe refetch),
 *     skeleton placeholders replace the title / pill / stats / footer text.
 *     Once data arrives, `PnlCardTemplateV2` renders on top with no layout shift.
 */
export function LiveCardPreview({
  payload,
  variant,
  templateId,
  format,
  timeframe,
  className,
  customBgUrl,
  nicknameOverride,
  fade = true,
  awaitingFreshData = false,
  fillHeight = false,
}: LiveCardPreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  // Default scale so the card paints correctly on first frame in the modal
  // (~712px wide preview area). Layout effect tightens it.
  const [scale, setScale] = useState(0.59)
  const [muted, setMuted] = useState(true)

  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const compute = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w === 0 || h === 0) return
      const next = Math.min(w / CARD_W, h / CARD_H)
      if (next > 0) setScale(next)
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const isVideo = format === "video"
  const videoSrc = isVideo
    ? (customBgUrl ?? `/share-card-bg/${templateId}.mp4`)
    : undefined
  const ready = !!(payload && variant) && !awaitingFreshData

  function handleFullscreen() {
    const el = wrapRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else el.requestFullscreen?.().catch(() => {})
  }

  function handleToggleMute() {
    const v = videoRef.current
    if (!v) return
    const next = !muted
    setMuted(next)
    v.muted = next
    if (!next) {
      const p = v.play()
      if (p && typeof p.catch === "function") p.catch(() => {})
    }
  }

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden bg-[#0A0A0A] ${className ?? ""}`}
      style={fillHeight ? { height: "100%" } : { aspectRatio: "1200 / 675" }}
    >
      {/* Card stage — centered both axes so fullscreen mode (where the
          browser stretches the wrapper to viewport size and the wrapper's
          aspect-ratio is overridden) shows the card vertically + horizontally
          centered with letterboxing instead of pinned to the top-left. */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: CARD_W,
          height: CARD_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
        }}
      >
        {/* Bg layer: <video> for format=video, CardBackground image stack
         *  otherwise. Both render immediately so the user sees the chosen
         *  variant the moment they click a thumbnail. */}
        {isVideo ? (
          <video
            ref={videoRef}
            key={videoSrc}
            src={videoSrc}
            autoPlay
            muted={muted}
            loop
            playsInline
            preload="auto"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: CARD_W,
              height: CARD_H,
              objectFit: "cover",
              zIndex: 0,
            }}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: CARD_W,
              height: CARD_H,
              backgroundColor: "#000000",
              zIndex: 0,
            }}
          >
            <CardBackground variant={templateId} customBgUrl={customBgUrl} />
          </div>
        )}

        {/* Chrome: real template once payload is ready, skeleton placeholder
         *  while loading. The video bg + structural layout are still visible
         *  beneath the skeleton so the preview is never a blank box. */}
        {ready ? (
          <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
            <PnlCardTemplateV2
              payload={payload!}
              variant={variant!}
              templateId={templateId}
              timeframe={timeframe}
              hideBgLayers={isVideo}
              customBgUrl={isVideo ? undefined : customBgUrl}
              nicknameOverride={nicknameOverride}
              fade={fade}
            />
          </div>
        ) : (
          <ChromeSkeleton videoBg={isVideo} />
        )}
      </div>

      {/* Floating preview controls — outside the scaled stage so they stay
          at native size regardless of preview scale. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end gap-1.5 p-2">
        {isVideo && (
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Unmute video" : "Mute video"}
            title={muted ? "Unmute" : "Mute"}
            className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={handleFullscreen}
          aria-label="Fullscreen preview"
          title="Fullscreen"
          className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

/**
 * Lightweight skeleton that mirrors the layout of `PnlCardTemplateV2` so the
 * user sees structure (header, hero pill, stats rows, footer-right blocks)
 * before share-card data resolves. Animated via a Tailwind-keyed pulse.
 *
 * `videoBg` mirrors the template's `hideBgLayers` toggle: when true the
 * vignette + darken layers stand alone over the live `<video>`; otherwise
 * `CardBackground` already painted them.
 */
function ChromeSkeleton({ videoBg }: { videoBg: boolean }) {
  const bar = (w: number, h: number) => (
    <div
      className="animate-pulse rounded-md bg-white/10"
      style={{ width: w, height: h }}
    />
  )
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1,
        width: CARD_W,
        height: CARD_H,
      }}
    >
      {/* Re-apply darken + vignette when sitting over a live video bg. */}
      {videoBg && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.40)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: "-25%",
              right: "-25%",
              background:
                "linear-gradient(90deg, rgba(0,0,0,.97) 0%, rgba(0,0,0,.90) 24%, rgba(0,0,0,.55) 40%, rgba(0,0,0,.10) 58%, rgba(0,0,0,0) 78%)",
              pointerEvents: "none",
            }}
          />
        </>
      )}

      {/* Frame inset matching template padding. */}
      <div
        style={{
          position: "absolute",
          inset: "36px 46px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header — keep real wordmark + icons so brand reads instantly. */}
        <HeaderBar />

        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            gap: 22,
            paddingTop: 12,
            maxWidth: 760,
          }}
        >
          {/* Title placeholder */}
          {bar(360, 42)}

          {/* Hero pill placeholder — lime so it reads as a pill, not a bar */}
          <div
            className="animate-pulse rounded-[14px]"
            style={{
              width: 460,
              height: 128,
              background:
                "linear-gradient(90deg, rgba(223,255,43,0.5), rgba(223,255,43,0.25))",
              boxShadow:
                "0 0 0 1px rgba(223,255,43,0.5), 0 0 60px rgba(223,255,43,0.25)",
            }}
          />

          {/* 3 stats rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{ display: "flex", alignItems: "center", gap: 32 }}
              >
                {bar(220, 32)}
                {bar(180, 32)}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer-right user pill + qr-card placeholders */}
      <div
        style={{
          position: "absolute",
          right: 46,
          bottom: 36,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 10,
        }}
      >
        {bar(180, 44)}
        {bar(260, 110)}
        {bar(160, 22)}
      </div>
    </div>
  )
}
