"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { MetricVariant } from "@/lib/share-card/variants"

export interface SnapshotEntry {
  blob: Blob
  url: string
}

export interface UseCardSnapshotsResult {
  snapshots: Map<string, SnapshotEntry>
  isReady: boolean
  errors: Map<string, string>
  containerRef: React.RefObject<HTMLDivElement | null>
}

function doubleRaf(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}

async function waitForFonts(): Promise<void> {
  if (typeof document === "undefined") return
  const fontsApi = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts
  if (fontsApi?.ready) {
    try {
      await fontsApi.ready
    } catch {
      // ignore
    }
  }
}

// Preload html-to-image eagerly so it's ready by the time we need to snapshot.
let htmlToImageModule: typeof import("html-to-image") | null = null
let htmlToImagePromise: Promise<typeof import("html-to-image")> | null = null

function preloadHtmlToImage(): Promise<typeof import("html-to-image")> {
  if (htmlToImageModule) return Promise.resolve(htmlToImageModule)
  if (!htmlToImagePromise) {
    htmlToImagePromise = import("html-to-image").then((mod) => {
      htmlToImageModule = mod
      return mod
    })
  }
  return htmlToImagePromise
}

// Module-level snapshot cache so reopening the same card is instant.
const snapshotCache = new Map<string, Map<string, SnapshotEntry>>()
const MAX_CACHE_SIZE = 8

/** Clear the snapshot cache — exposed for test teardown. */
export function clearSnapshotCache(): void {
  for (const [, entries] of snapshotCache) {
    for (const [, entry] of entries) URL.revokeObjectURL(entry.url)
  }
  snapshotCache.clear()
}

/**
 * Renders every variant of the current card into hidden DOM and takes a PNG
 * snapshot of each via html-to-image. Returns a Map keyed by variant id.
 *
 * The consumer must render <PnlCardTemplateV2 /> nodes inside `containerRef`,
 * each annotated with `data-variant-id={variant.id}`. This hook walks those
 * nodes when snapshots are taken.
 */
export function useCardSnapshots(
  payload: ShareCardDataResponseDto | undefined,
  variants: readonly MetricVariant[],
  templateId?: string,
  slogan?: string,
): UseCardSnapshotsResult {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [snapshots, setSnapshots] = useState<Map<string, SnapshotEntry>>(new Map())
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [isReady, setIsReady] = useState(false)

  const cacheKey = useMemo(() => {
    if (!payload) return ""
    const ids = variants.map((v) => v.id).join("|")
    return `${JSON.stringify(payload)}::${ids}::${templateId ?? ""}::${slogan ?? ""}`
  }, [payload, variants, templateId, slogan])

  const lastKeyRef = useRef<string>("")

  // Start preloading html-to-image as soon as any useCardSnapshots hook mounts.
  useEffect(() => {
    preloadHtmlToImage()
  }, [])

  useEffect(() => {
    if (!payload || !cacheKey) {
      lastKeyRef.current = ""
      return
    }

    // Skip redundant capture when deps (e.g. `variants` ref) change but fingerprint is unchanged.
    if (cacheKey === lastKeyRef.current) return

    // Check module-level cache first — reopening the same card is instant.
    const cached = snapshotCache.get(cacheKey)
    if (cached) {
      lastKeyRef.current = cacheKey
      setSnapshots(cached)
      setErrors(new Map())
      setIsReady(true)
      return
    }

    let cancelled = false
    /** True once this run commits snapshots — Strict Mode cleanup uses this to avoid blocking retry */
    let committed = false
    setIsReady(false)

    // Preload header logo so html-to-image captures it (offscreen <img> may not
    // trigger browser network when rendered far off-screen).
    async function preloadHeaderImages(): Promise<void> {
      const urls = ['/share-card/vezta-wordmark-lockup.png']
      await Promise.all(
        urls.map(
          (src) =>
            new Promise<void>((resolve) => {
              const img = new Image()
              img.onload = () => resolve()
              img.onerror = () => resolve() // don't block on missing assets
              img.src = src
            }),
        ),
      )
    }

    const captureAll = async () => {
      await waitForFonts()
      await doubleRaf()
      await preloadHeaderImages()
      await doubleRaf()

      const container = containerRef.current
      if (!container) {
        if (!cancelled) {
          const errs = new Map<string, string>()
          for (const v of variants) errs.set(v.id, "Container not mounted")
          setErrors(errs)
          setIsReady(true)
        }
        return
      }

      let htmlToImage: typeof import("html-to-image")
      try {
        htmlToImage = await preloadHtmlToImage()
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load html-to-image"
          const next = new Map<string, string>()
          for (const v of variants) next.set(v.id, message)
          setErrors(next)
          setIsReady(true)
        }
        return
      }

      const entries: Array<[string, SnapshotEntry]> = []
      const errs = new Map<string, string>()

      await Promise.all(
        variants.map(async (variant) => {
          const el = container.querySelector<HTMLElement>(
            `[data-variant-id="${variant.id}"]`,
          )
          if (!el) {
            errs.set(variant.id, "Template not mounted")
            return
          }
          try {
            const blob = await htmlToImage.toBlob(el, {
              pixelRatio: 2,
              cacheBust: false,
              backgroundColor: "#000000",
              skipFonts: false,
              width: 1200,
              height: 675,
            })
            if (!blob) {
              errs.set(variant.id, "Empty snapshot")
              return
            }
            const url = URL.createObjectURL(blob)
            entries.push([variant.id, { blob, url }])
          } catch (err) {
            const message = err instanceof Error ? err.message : "Snapshot failed"
            errs.set(variant.id, message)
          }
        }),
      )

      if (cancelled) {
        for (const [, entry] of entries) URL.revokeObjectURL(entry.url)
        return
      }

      committed = true
      lastKeyRef.current = cacheKey

      const result = new Map(entries)

      // Store in module-level cache (LRU eviction by count).
      if (snapshotCache.size >= MAX_CACHE_SIZE) {
        const first = snapshotCache.keys().next().value
        if (first !== undefined) {
          const evicted = snapshotCache.get(first)
          if (evicted) {
            for (const [, entry] of evicted) URL.revokeObjectURL(entry.url)
          }
          snapshotCache.delete(first)
        }
      }
      snapshotCache.set(cacheKey, result)

      setSnapshots(result)
      setErrors(errs)
      setIsReady(true)
    }

    void captureAll()

    return () => {
      cancelled = true
      // React Strict Mode runs effect → cleanup → effect again before `captureAll` finishes.
      // Without clearing `lastKeyRef`, the second run hits `cacheKey === lastKeyRef.current`
      // (we previously set the ref too early) and never snapshots — Copy Image stays broken until
      // the user changes template (new cacheKey).
      if (!committed) lastKeyRef.current = ""
    }
  }, [cacheKey, payload, variants])

  // Revoke only component-local snapshot URLs on unmount — cached entries stay alive.
  useEffect(() => {
    return () => {
      setSnapshots((prev) => {
        for (const [, entry] of prev) URL.revokeObjectURL(entry.url)
        return new Map()
      })
    }
  }, [])

  return { snapshots, isReady, errors, containerRef }
}
