"use client"

export type BgVariant =
  | "earth"
  | "minimal"
  | "trump"
  | "pepes"
  | "pepe-game"
  | "meme-collage"
  | "feels-good"
  | "its-over"
  | "loop-1"
  | "loop-2"

export const BG_VARIANTS: { id: BgVariant; name: string }[] = [
  { id: "earth", name: "Earth" },
  { id: "minimal", name: "Minimal" },
  { id: "trump", name: "Trump" },
  { id: "pepes", name: "Pepes" },
  { id: "pepe-game", name: "Pepe Game" },
  { id: "meme-collage", name: "Meme Wall" },
  { id: "feels-good", name: "Feels Good" },
  { id: "its-over", name: "It's Over" },
  { id: "loop-1", name: "Loop 1" },
  { id: "loop-2", name: "Loop 2" },
]

type VignettePreset = "none" | "soft" | "hard" | "extreme"

const VIGNETTE: Record<VignettePreset, string> = {
  none: "transparent",
  // Original ref stops — soft, smooth fade. The gradient div below extends
  // far beyond the card width so these percentage stops stretch over a wider
  // physical area; `overflow: hidden` on the card clips the parts that fall
  // outside the visible 1200×675 frame.
  soft: "linear-gradient(90deg, rgba(0,0,0,.92) 0%, rgba(0,0,0,.55) 35%, rgba(0,0,0,0) 65%)",
  hard:
    "linear-gradient(90deg, rgba(0,0,0,.97) 0%, rgba(0,0,0,.90) 24%, rgba(0,0,0,.55) 40%, rgba(0,0,0,.10) 58%, rgba(0,0,0,0) 78%), " +
    "linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,.45) 100%), " +
    "linear-gradient(180deg, rgba(0,0,0,.40) 0%, rgba(0,0,0,0) 18%)",
  extreme:
    "linear-gradient(90deg, rgba(0,0,0,.98) 0%, rgba(0,0,0,.94) 28%, rgba(0,0,0,.65) 44%, rgba(0,0,0,.20) 62%, rgba(0,0,0,.10) 80%, rgba(0,0,0,.05) 100%), " +
    "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,.50) 100%), " +
    "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 20%)",
}

interface BgConfig {
  base: string
  image?: string
  imagePos?: string
  imageSize?: string
  imageRepeat?: string
  imageFilter?: string
  imageOpacity?: number
  glow?: string
  grid?: boolean
  vignette: VignettePreset
}

const VARIANTS: Record<BgVariant, BgConfig> = {
  earth: {
    base: "#000000",
    image: "/share-card-bg/earth.png",
    imagePos: "right -8% top -10%",
    imageSize: "72% 130%",
    imageRepeat: "no-repeat",
    imageOpacity: 0.9,
    vignette: "soft",
  },
  minimal: {
    base: "radial-gradient(ellipse at 80% 50%, rgba(223,255,43,.06), rgba(0,0,0,0) 55%), #050505",
    grid: true,
    vignette: "none",
  },
  trump: {
    base: "#000000",
    image: "/share-card-bg/trump.png",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.9) brightness(.85) contrast(1.02)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.08), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
  pepes: {
    base: "radial-gradient(ellipse at 75% 50%, rgba(40,80,30,.4), rgba(0,0,0,0) 55%), #001a04",
    image: "/share-card-bg/pepes.png",
    imagePos: "center",
    imageSize: "260px auto",
    imageRepeat: "repeat",
    imageFilter: "saturate(.95) brightness(.78) contrast(1.02)",
    imageOpacity: 0.8,
    glow: "radial-gradient(ellipse at 70% 50%, rgba(223,255,43,.16), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
  "pepe-game": {
    base: "#000000",
    image: "/share-card-bg/pepe-game.jpg",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.88) brightness(.78) contrast(1.02)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.10), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
  "meme-collage": {
    base: "#000000",
    image: "/share-card-bg/meme-collage.png",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.85) brightness(.7) contrast(1.05)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.08), rgba(0,0,0,0) 55%)",
    vignette: "extreme",
  },
  "feels-good": {
    base: "#000000",
    image: "/share-card-bg/feels-good.png",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.9) brightness(.78) contrast(1.02)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.10), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
  "its-over": {
    base: "#000000",
    image: "/share-card-bg/its-over.png",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.85) brightness(.72) contrast(1.05)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.08), rgba(0,0,0,0) 55%)",
    vignette: "extreme",
  },
  "loop-1": {
    base: "#000000",
    image: "/share-card-bg/loop-1.gif",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.9) brightness(.78) contrast(1.02)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.08), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
  "loop-2": {
    base: "#000000",
    image: "/share-card-bg/loop-2.gif",
    imagePos: "center right",
    imageSize: "cover",
    imageRepeat: "no-repeat",
    imageFilter: "saturate(.9) brightness(.78) contrast(1.02)",
    glow: "radial-gradient(ellipse at 75% 55%, rgba(223,255,43,.08), rgba(0,0,0,0) 55%)",
    vignette: "hard",
  },
}

interface CardBackgroundProps {
  variant: BgVariant
  /** When true, skip the base + image layers (only render glow + vignette
   *  + darken). Used by `LiveVideoPreview` so the underlying `<video>`
   *  element shows through. */
  hideBgLayers?: boolean
  /** Override the image layer with a custom URL (user upload). Falls back to
   *  the variant's configured image when undefined. */
  customBgUrl?: string
  /** Toggle the left-side vignette gradient. Default true. When false the
   *  bg shows through cleanly behind the foreground text — same toggle
   *  drives both preview and downloaded snapshot/MP4. */
  fade?: boolean
}

export function CardBackground({
  variant,
  hideBgLayers = false,
  customBgUrl,
  fade = true,
}: CardBackgroundProps) {
  const baseCfg = VARIANTS[variant]
  // Apply custom upload overrides — fill image, force `cover` size + sane
  // defaults so any user upload renders correctly.
  const cfg = customBgUrl
    ? {
        ...baseCfg,
        image: customBgUrl,
        imagePos: "center",
        imageSize: "cover",
        imageRepeat: "no-repeat",
        imageFilter: undefined,
        imageOpacity: 1,
      }
    : baseCfg

  return (
    <>
      {/* Base + grid + image — skipped when caller provides their own bg
       *  element behind this component (e.g. live <video> preview). */}
      {!hideBgLayers && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 0,
              background: cfg.base,
            }}
          />

          {cfg.grid && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 0,
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px)",
                backgroundSize: "64px 64px",
              }}
            />
          )}

          {cfg.image && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 0,
                backgroundImage: `url('${cfg.image}')`,
                backgroundPosition: cfg.imagePos ?? "center",
                backgroundSize: cfg.imageSize ?? "cover",
                backgroundRepeat: cfg.imageRepeat ?? "no-repeat",
                filter: cfg.imageFilter,
                opacity: cfg.imageOpacity,
              }}
            />
          )}
        </>
      )}

      {/* Global darken layer — flat dim over the bg image so saturated
       *  meme imagery doesn't compete with the foreground content. Tied
       *  to `fade` so the toggle reveals the bg unobstructed. */}
      {fade && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            background: "rgba(0,0,0,0.55)",
          }}
        />
      )}

      {/* Lime glow overlay */}
      {cfg.glow && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            background: cfg.glow,
            mixBlendMode: "screen",
          }}
        />
      )}

      {/* Vignette for left-side text legibility — the gradient div is
       *  intentionally larger than the card (left/right -25% each) so the
       *  percentage stops stretch over ~150% width. This makes the dark→
       *  transparent transition span a much larger visual distance, leaving
       *  the right edge softer and showing more bg through. The card root
       *  has `overflow: hidden` so parts outside are clipped. */}
      {fade && cfg.vignette !== "none" && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: "-25%",
            right: "-25%",
            zIndex: 1,
            pointerEvents: "none",
            background: VIGNETTE[cfg.vignette],
          }}
        />
      )}
    </>
  )
}
