"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { Maximize2, Volume2, VolumeX } from "lucide-react"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { MetricVariant } from "@/lib/share-card/variants"
import { PnlCardTemplateV2 } from "./template/pnl-card-template-v2"
import type { BgVariant } from "./template/card-background"

interface LiveVideoPreviewProps {
  payload: ShareCardDataResponseDto | undefined
  variant: MetricVariant | undefined
  templateId: BgVariant
  timeframe?: string
  className?: string
  /** User-uploaded video URL — overrides the variant's preset MP4. */
  customVideoUrl?: string
}

const CARD_W = 1200
const CARD_H = 675

/**
 * Live video-backed card preview. The 1200×675 template is rendered at native
 * size and scaled down via CSS transform to fit the available preview area.
 *
 * Layout:
 *   - Outer wrap: w-full + 16:9 aspect-ratio so the parent allocates the right
 *     amount of vertical space.
 *   - Inner stage: absolutely positioned, sized 1200×675, scaled by `scale`
 *     and translated into the wrap's center via CSS transform.
 *   - <video> at z=0, chrome <PnlCardTemplateV2 hideBgLayers /> at z=1.
 */
export function LiveVideoPreview({
  payload,
  variant,
  templateId,
  timeframe,
  className,
  customVideoUrl,
}: LiveVideoPreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  // Reasonable default for the modal preview width (~712px) so the card
  // already shows correctly on the very first paint. The layout effect below
  // measures the actual wrap and tightens the value.
  const [scale, setScale] = useState(0.59)
  // Browsers require `muted` for autoplay without a user gesture. We start
  // muted and let the user toggle audio via the speaker button (counts as a
  // gesture, so unmute always succeeds).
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

  // Custom upload takes precedence over the preset MP4 path.
  const bgSrc = customVideoUrl ?? `/share-card-bg/${templateId}.mp4`

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden rounded-xl bg-[#0A0A0A] ${className ?? ""}`}
      style={{ aspectRatio: "1200 / 675" }}
    >
      {/* Inner stage: 1200×675 anchored top-left, scaled down with origin
       *  top-left so the visual top-left aligns with the wrap's top-left. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: CARD_W,
          height: CARD_H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {/* Live MP4 bg */}
        <video
          ref={videoRef}
          key={bgSrc}
          src={bgSrc}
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
        {/* Chrome (header / pill / stats / footer / vignette / darken) */}
        {payload && variant && (
          <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
            <PnlCardTemplateV2
              payload={payload}
              variant={variant}
              templateId={templateId}
              timeframe={timeframe}
              hideBgLayers
            />
          </div>
        )}
      </div>

      {/* Floating controls — lay outside the scaled stage so they stay
          finger-sized regardless of preview scale. Mute toggle + fullscreen. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-end gap-1.5 p-2">
        <button
          type="button"
          onClick={() => {
            const v = videoRef.current
            if (!v) return
            const next = !muted
            setMuted(next)
            v.muted = next
            if (!next) {
              // Resume play in case the browser paused on unmute.
              const p = v.play()
              if (p && typeof p.catch === "function") p.catch(() => {})
            }
          }}
          aria-label={muted ? "Unmute video" : "Mute video"}
          title={muted ? "Unmute" : "Mute"}
          className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-md bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            const el = wrapRef.current
            if (!el) return
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
            else el.requestFullscreen?.().catch(() => {})
          }}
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
