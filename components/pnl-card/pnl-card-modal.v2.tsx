"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { keepPreviousData } from "@tanstack/react-query"
import { Copy, Download, ImageIcon, Loader2, Share2, Video } from "lucide-react"
import { XIcon } from "@/components/icons/x-icon"
import { buildTraderPnlShareUrl, buildTwitterIntent } from "@/lib/share-intents"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { shareCardFont } from "@/lib/fonts/share-card"
import {
  VARIANTS_BY_TYPE,
  type MetricVariant,
  type PnlCardType,
} from "@/lib/share-card/variants"
import { useGetShareCardData } from "@/lib/api/gen/hooks/shareCardController/useGetShareCardData"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { TraderProfileResponseDto } from "@/lib/api/gen/models/TraderProfileResponseDto"
import type { GetShareCardDataQueryParams } from "@/lib/api/gen/models/GetShareCardData"
import { traderSharePayloadFromProfile } from "@/lib/share-card/trader-share-seed-from-profile"
import { PnlCardTemplateV2 } from "./template/pnl-card-template-v2"
import { PNL_CARD_TEMPLATES, DEFAULT_TEMPLATE_ID } from "./template/pnl-card-templates"
import type { BgVariant } from "./template/card-background"
import { LiveCardPreview } from "./live-card-preview"
import { TemplatePicker } from "./template-picker"
import { useCardSnapshots } from "./use-card-snapshots"
import { usePublishCard } from "./use-publish-card"

export interface PnlCardModalV2Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: {
    type: PnlCardType
    positionId?: string
    marketId?: string
    subjectAddress?: string
    kalshiNickname?: string
    timeframe?: "1D" | "7D" | "30D" | "ALL"
    /** Chart-period trader profile — skips `/share-card/data` until modal timeframe ≠ initial */
    traderProfileSeed?: TraderProfileResponseDto | null
    /** Prefills the footer 𝕏-style pill on the card */
    defaultNickname?: string
  }
  title?: string
}

type Timeframe = "1D" | "7D" | "30D" | "ALL"
const TIMEFRAMES: { label: string; value: Timeframe }[] = [
  { label: "1D", value: "1D" },
  { label: "7D", value: "7D" },
  { label: "30D", value: "30D" },
  { label: "MAX", value: "ALL" },
]

type Format = "image" | "video"

/** Static-image background ids — Download produces PNG via html-to-image. */
const IMAGE_VARIANT_IDS: BgVariant[] = [
  "earth",
  "minimal",
  "trump",
  "pepes",
  "pepe-game",
  "meme-collage",
  "feels-good",
  "its-over",
]
/** Animated background ids — Download produces MP4 via backend ffmpeg pipeline. */
const VIDEO_VARIANT_IDS: BgVariant[] = ["loop-1", "loop-2"]

/**
 * V2 PnL-share modal. Layout (top → bottom):
 *   card preview → Image/Video tabs → template thumbnails (horizontal scroll
 *   + Upload tile) → action bar (timeframe pills + Download / Copy).
 */
/** Header copy by share type. Falls back to caller-provided `title` prop
 *  when set; otherwise derived so a position-row share opens "Share Position"
 *  rather than "Share PnL". */
const HEADER_BY_TYPE: Record<PnlCardType, { title: string; subtitle: string }> = {
  TRADER: { title: "Share PnL", subtitle: "Pick a background and post your run" },
  POSITION: { title: "Share Position", subtitle: "Show this position with a background" },
  MARKET: { title: "Share Market", subtitle: "Show your run on this market" },
  LEADERBOARD: { title: "Share Leaderboard", subtitle: "Show the leaderboard standing" },
  HOLDINGS: { title: "Share Holdings", subtitle: "Pick a background and post your run" },
  ACTIVITY: { title: "Share Activity", subtitle: "Pick a background and post your run" },
}

export function PnlCardModalV2({
  open,
  onOpenChange,
  initial,
  title,
}: PnlCardModalV2Props) {
  const type = initial.type
  /** POSITION/MARKET cards are a single snapshot — no chart-style window */
  const needsShareCardTimeframe =
    type === "TRADER" ||
    type === "LEADERBOARD"
  const variants = VARIANTS_BY_TYPE[type]
  const header = HEADER_BY_TYPE[type] ?? HEADER_BY_TYPE.TRADER
  const headerTitle = title ?? header.title
  const headerSubtitle = header.subtitle
  const [templateId, setTemplateId] = useState<BgVariant>(DEFAULT_TEMPLATE_ID)
  const [timeframe, setTimeframe] = useState<Timeframe>(initial.timeframe ?? "7D")
  const previewTimeframe = needsShareCardTimeframe
    ? timeframe === "ALL"
      ? "MAX"
      : timeframe
    : undefined
  const [format, setFormat] = useState<Format>("image")
  const [nickname, setNickname] = useState(
    () => initial.defaultNickname?.trim() ?? "",
  )
  // User-uploaded custom background. Lives in modal state (not persisted).
  // When set, the active templateId becomes the special id `custom-image` /
  // `custom-video`, and the preview renders using the blob URL directly.
  const [customBg, setCustomBg] = useState<{
    kind: "image" | "video"
    url: string
    name: string
  } | null>(null)
  // Left-side vignette toggle. Default on (matches existing template look);
  // when off, the bg shows through cleanly. Drives both the live preview
  // and the downloaded snapshot/MP4 so what the user sees is what gets shared.
  const [fade, setFade] = useState(true)
  const customTemplateId: BgVariant = "earth" // fallback config; visuals come from customBgUrl override

  const handleSelectTemplate = useCallback((id: string) => {
    // Selecting any built-in template clears the custom upload — user is
    // explicitly opting out of their upload.
    setCustomBg(null)
    setTemplateId(id as BgVariant)
  }, [])

  /** Receives the upload from `<TemplatePicker onUpload>`. Stores the blob
   *  URL in modal state and auto-selects the custom slot. */
  const handleUpload = useCallback(
    (file: File, blobUrl: string) => {
      // Free the previous blob URL to avoid leaks on rapid re-uploads.
      setCustomBg((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { kind: format, url: blobUrl, name: file.name }
      })
      // For video uploads make sure we're on the Video tab so the preview
      // can play the file via <video>; image uploads render in InstantPreview.
      if (file.type.startsWith("video/") && format !== "video") {
        setFormat("video")
      } else if (file.type.startsWith("image/") && format !== "image") {
        setFormat("image")
      }
    },
    [format],
  )

  // Cleanup blob URL on unmount.
  useEffect(() => {
    return () => {
      if (customBg) URL.revokeObjectURL(customBg.url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Switching tabs always resets to the first variant of the new format and
  // clears any user-uploaded custom bg — gives the user a predictable,
  // canonical starting point each time they flip Image ↔ Video.
  const handleSelectFormat = useCallback((next: Format) => {
    setFormat(next)
    setCustomBg((prev) => {
      if (prev) URL.revokeObjectURL(prev.url)
      return null
    })
    setTemplateId(
      next === "video" ? VIDEO_VARIANT_IDS[0] : IMAGE_VARIANT_IDS[0],
    )
  }, [])

  const visibleTemplates = useMemo(() => {
    const ids = format === "video" ? VIDEO_VARIANT_IDS : IMAGE_VARIANT_IDS
    return PNL_CARD_TEMPLATES.filter((tpl) => ids.includes(tpl.id))
  }, [format])

  const queryParams = useMemo<GetShareCardDataQueryParams>(() => {
    const nick = initial.kalshiNickname?.trim()
    return {
      type,
      ...(needsShareCardTimeframe ? { timeframe } : {}),
      ...(initial.positionId ? { positionId: initial.positionId } : {}),
      ...(initial.marketId ? { marketId: initial.marketId } : {}),
      ...(nick ? { kalshiNickname: nick } : {}),
      ...(!nick && initial.subjectAddress ? { subjectAddress: initial.subjectAddress } : {}),
    }
  }, [
    type,
    timeframe,
    needsShareCardTimeframe,
    initial.positionId,
    initial.marketId,
    initial.subjectAddress,
    initial.kalshiNickname,
  ])

  const initialTimeframe = (initial.timeframe ?? "7D") as Timeframe

  const traderShareSeedPayload = useMemo(() => {
    if (!open || type !== "TRADER" || initial.kalshiNickname?.trim()) return undefined
    const seed = initial.traderProfileSeed
    if (!seed) return undefined
    if (timeframe !== initialTimeframe) return undefined
    const pts = seed.pnlChart?.length ?? 0
    if (pts < 2 && !Number.isFinite(seed.pnl)) return undefined
    return traderSharePayloadFromProfile(seed, timeframe)
  }, [
    open,
    type,
    timeframe,
    initialTimeframe,
    initial.traderProfileSeed,
    initial.kalshiNickname,
  ])

  // Always fetch from API so we get referralCode (needed for QR + invite code).
  // Use traderShareSeedPayload as instant placeholder while the request is in-flight.
  const fetchShareCardData = open

  const dataQuery = useGetShareCardData(queryParams, {
    query: {
      enabled: fetchShareCardData,
      placeholderData: keepPreviousData,
    },
  })

  const serverPayload = dataQuery.data as ShareCardDataResponseDto | undefined

  // API data wins (has referralCode); seed is the instant placeholder before API resolves.
  const rawPayload = serverPayload ?? traderShareSeedPayload

  const payload = useMemo(() => rawPayload, [rawPayload])

  /** Show skeleton only when there is truly no data — not when seed is covering the wait. */
  const previewAwaitingFreshData =
    open &&
    dataQuery.isFetching &&
    rawPayload == null

  // Pass custom upload URL + nickname + fade as the 4th cacheKey slot so
  // editing any of them forces a fresh PNG snapshot for the image variants.
  const snapshotKey = `${customBg?.kind === "image" ? customBg.url : ""}::${nickname}::fade=${fade}`
  const { snapshots, isReady, containerRef } = useCardSnapshots(
    payload,
    variants,
    templateId,
    snapshotKey,
  )

  const activeVariant: MetricVariant = variants[0]
  const activeSnapshot = snapshots.get(activeVariant?.id ?? "")

  const { publishAsync, isPublishing } = usePublishCard()

  const [stalePreviewUrl, setStalePreviewUrl] = useState<string | undefined>()
  useEffect(() => {
    if (activeSnapshot?.url) setStalePreviewUrl(activeSnapshot.url)
  }, [activeSnapshot?.url])

  // Format drives Download behavior: 'image' → PNG snapshot via html-to-image;
  // 'video' → backend ffmpeg pipeline (animated MP4 with audio).
  const isAnimatedTemplate = format === "video"
  const [isMp4Downloading, setIsMp4Downloading] = useState(false)

  const subjectId =
    initial.subjectAddress ?? payload?.callerHandle ?? "" // backend resolves UUID/wallet/handle

  // --- Actions ---
  const handleDownload = useCallback(async () => {
    if (isAnimatedTemplate) {
      // Custom-uploaded video can't be processed by the backend MP4 pipeline
      // yet (would need an upload endpoint that takes the file → composites).
      // Tell the user explicitly instead of silently falling back.
      if (customBg?.kind === "video") {
        toast.error(
          "Custom video download is preview-only for now. Use a built-in Loop variant or download via OBS / screen recorder.",
        )
        return
      }
      // Backend renders animated MP4 by compositing card chrome over the source
      // video. Falls back to PNG snapshot if the MP4 endpoint fails.
      if (!subjectId) {
        toast.error("Subject not resolved — cannot download MP4")
        return
      }
      setIsMp4Downloading(true)
      try {
        const params = new URLSearchParams({ variant: templateId })
        if (needsShareCardTimeframe && timeframe !== "ALL") {
          params.set("timeframe", timeframe)
        }
        // Forward the user-typed nickname so the backend renders the user
        // pill with the same handle the modal preview shows. Empty → user
        // pill hidden.
        if (nickname.trim()) params.set("handle", nickname.trim())
        // Mirror the modal's fade toggle so the downloaded MP4 matches the
        // preview. Backend opts in by reading this flag in its render
        // pipeline; when absent, server-side default (fade on) is used.
        if (!fade) params.set("fade", "false")
        const res = await fetch(
          `/api/v1/og/pnl/${encodeURIComponent(subjectId)}/mp4?${params.toString()}`,
        )
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `vezta-pnl-${templateId}.mp4`
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(url)
        toast.success("Animated MP4 downloaded")
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to render MP4"
        toast.error(`Failed to download MP4: ${msg}`)
      } finally {
        setIsMp4Downloading(false)
      }
      return
    }

    const snap = activeSnapshot
    if (!snap) {
      toast.error("Card not ready yet")
      return
    }
    try {
      const link = document.createElement("a")
      link.href = snap.url
      link.download = `vezta-pnl-${activeVariant.id}.png`
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success("Card downloaded")
    } catch {
      toast.error("Failed to download")
    }
  }, [
    activeSnapshot,
    activeVariant?.id,
    customBg,
    fade,
    isAnimatedTemplate,
    nickname,
    needsShareCardTimeframe,
    subjectId,
    templateId,
    timeframe,
  ])

  /**
   * Open X compose with the card URL pre-filled. After the tweet is posted,
   * X auto-unfurls the URL and embeds the OG image as a Twitter Card preview.
   *
   * TRADER: live OG URL via `/share/pnl/{id}` — the backend renders the card
   * on-the-fly from fresh data.
   *
   * POSITION / MARKET / LEADERBOARD: publish the client-rendered PNG snapshot
   * first, then share the permanent `/card/{slug}` URL so the X unfurl
   * preview shows the correct card (not the trader OG image).
   *
   * Animated MP4 share is gated behind a future OAuth-based flow — disabled
   * here with "Coming soon".
   */
  const handleShareToX = useCallback(async () => {
    if (!subjectId) {
      toast.error("Subject not resolved — cannot share")
      return
    }
    if (isAnimatedTemplate) {
      toast("Animated MP4 share is coming soon")
      return
    }

    const snap = activeSnapshot

    // Copy image to clipboard first, then navigate to X after 1s delay.
    if (snap?.blob) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": snap.blob }),
        ])
        toast.success("Image copied — opening X in a moment")
        await new Promise((r) => setTimeout(r, 1000))
      } catch {
        toast.error("Could not copy image — opening X anyway")
      }
    }

    // User-scoped cards: backend OG endpoint can render these live.
    if (type === "TRADER") {
      const text = "My PnL on @vezta_io"
      const cardUrl = buildTraderPnlShareUrl(subjectId, {
        timeframe: timeframe === "ALL" ? "ALL" : timeframe,
      })
      const intent = buildTwitterIntent({ text, url: cardUrl })
      window.open(intent, "_blank", "noopener,noreferrer")
      return
    }

    // Position / Market / Leaderboard: publish the snapshot then share the
    // permanent /card/{slug} URL.
    if (!snap?.blob) {
      toast.error("Card image not ready yet — try again in a moment")
      return
    }

    try {
      const result = await publishAsync({
        meta: queryParams,
        variantId: activeVariant?.id ?? "",
        blob: snap.blob,
        clientTier: payload?.tier,
      })
      const text = "My PnL on @vezta_io"
      const intent = buildTwitterIntent({ text, url: result.publicUrl })
      window.open(intent, "_blank", "noopener,noreferrer")
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to publish card"
      toast.error(msg)
    }
  }, [
    isAnimatedTemplate,
    subjectId,
    timeframe,
    type,
    activeSnapshot,
    publishAsync,
    queryParams,
    activeVariant?.id,
    payload?.tier,
  ])

  const handleCopyImage = useCallback(async () => {
    if (isAnimatedTemplate) {
      toast.error("Cannot copy animated content as image")
      return
    }
    const snap = activeSnapshot
    if (!snap?.blob) {
      toast.error("Card image not ready yet — try again in a moment")
      return
    }
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": snap.blob }),
      ])
      toast.success("Image copied — paste anywhere to share")
    } catch {
      toast.error("Copy failed — try Download instead")
    }
  }, [activeSnapshot, isAnimatedTemplate])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Radix Dialog renders via Portal so the modal sits outside the
        // caller's DOM subtree — but React synthetic events bubble via the
        // component tree, so clicks inside still reach the parent row's
        // onClick (e.g. PositionRow → router.push). Halt the bubble here so
        // every click inside the modal stays inside the modal.
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-[calc(100%-2rem)] !max-w-[520px] flex-col gap-0 overflow-hidden rounded-2xl border border-white/5 bg-[#0E0E0E] p-0 shadow-2xl [&>button:first-child]:right-5 [&>button:first-child]:top-5 [&>button:first-child]:rounded-md [&>button:first-child]:bg-white/5 [&>button:first-child]:p-1.5 [&>button:first-child]:text-white/60 [&>button:first-child]:opacity-100 [&>button:first-child]:transition-colors [&>button:first-child]:hover:bg-white/10 [&>button:first-child]:hover:text-white"
      >
        <DialogTitle className="sr-only">{headerTitle} card</DialogTitle>
        <DialogDescription className="sr-only">
          Customize and download your share card
        </DialogDescription>

        {/* Modal header — orients the user, keeps the close button from sitting on top of the card */}
        <div className="flex shrink-0 items-center gap-2 border-b border-white/5 px-6 py-4">
          <Share2 className="h-4 w-4 text-[#D4FF2B]" />
          <span className="font-display text-sm font-semibold tracking-wide text-white">
            {headerTitle}
          </span>
          <span className="text-xs font-medium text-white/40">
            · {headerSubtitle}
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {needsShareCardTimeframe ? (
            <div className="inline-flex w-fit items-center rounded-lg border border-white/5 bg-[#141414] p-1">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.value}
                  type="button"
                  onClick={() => setTimeframe(tf.value)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    timeframe === tf.value
                      ? "bg-white text-[#0A0A0A]"
                      : "text-white/55 hover:text-white",
                  )}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="pnl-card-nickname"
              className="text-[11px] font-semibold uppercase tracking-[1.5px] text-white/40"
            >
              Nickname
            </label>
            <Input
              id="pnl-card-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="@yourhandle — optional"
              autoComplete="off"
              spellCheck={false}
              className="h-10 border-white/10 bg-[#141414] text-sm text-white placeholder:text-white/35 focus-visible:border-white/25 focus-visible:ring-white/15 md:text-sm"
            />
          </div>

          {/* Card preview — single live component for both formats. Bg +
              chrome structure paint immediately; skeleton placeholders fill
              for text fields until share-card data resolves. */}
          <div
            className="flex shrink-0 items-center justify-center overflow-hidden border border-white/5 bg-[#0A0A0A] w-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.02)]"
            style={{ aspectRatio: "1200 / 675" }}
            aria-busy={previewAwaitingFreshData}
          >
            <LiveCardPreview
              payload={payload}
              variant={activeVariant}
              templateId={templateId}
              format={format}
              timeframe={previewTimeframe}
              customBgUrl={customBg ? customBg.url : undefined}
              nicknameOverride={nickname}
              fade={fade}
              awaitingFreshData={previewAwaitingFreshData}
            />
          </div>

          {/* Format tabs (Image / Video) + fade toggle on the right. The
              fade switch drives both the live preview and the downloaded
              snapshot/MP4 — what you see is what you share. */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-white/5 bg-[#141414] p-1">
              <button
                type="button"
                onClick={() => handleSelectFormat("image")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  format === "image"
                    ? "bg-[#262626] text-white shadow-sm"
                    : "text-white/55 hover:text-white",
                )}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Image
              </button>
              <button
                type="button"
                onClick={() => handleSelectFormat("video")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  format === "video"
                    ? "bg-[#262626] text-white shadow-sm"
                    : "text-white/55 hover:text-white",
                )}
              >
                <Video className="h-3.5 w-3.5" />
                Video
              </button>
            </div>

            <label
              htmlFor="pnl-card-fade-toggle"
              className="inline-flex cursor-pointer select-none items-center gap-2 rounded-lg border border-white/5 bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white/70 transition-colors hover:text-white"
              title="Toggle the left-side dark fade overlay. Off = full bg shows through; affects download too."
            >
              <span>Fade</span>
              <Switch
                id="pnl-card-fade-toggle"
                size="sm"
                checked={fade}
                onCheckedChange={setFade}
                className="[&_[data-slot=switch-thumb]]:translate-y-[0.5px]"
              />
            </label>
          </div>

          {/* Template background thumbnails */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-white/40">
              Background
            </span>
            <TemplatePicker
              templates={visibleTemplates}
              activeTemplateId={templateId}
              onSelect={handleSelectTemplate}
              uploadKind={format}
              onUpload={handleUpload}
            />
          </div>
        </div>

        {/* Sticky action bar — separated from scroll area so controls never get pushed off on short viewports */}
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-white/5 bg-[#0B0B0B] px-6 py-4">
          {/* Download / Copy buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={
                isMp4Downloading ||
                (isAnimatedTemplate
                  ? !subjectId
                  : previewAwaitingFreshData || !activeSnapshot)
              }
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white/20 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              {isMp4Downloading
                ? "Rendering…"
                : isAnimatedTemplate
                  ? "Download MP4"
                  : "Download"}
            </button>
            {!isAnimatedTemplate && (
              activeSnapshot ? (
                <button
                  type="button"
                  onClick={handleCopyImage}
                  title="Copy image to clipboard — paste directly into any chat or app"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-white/20 hover:bg-white/10"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Image
                </button>
              ) : (
                <span
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white/40"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating…
                </span>
              )
            )}
            <button
              type="button"
              onClick={handleShareToX}
              disabled={
                !subjectId ||
                isAnimatedTemplate ||
                isPublishing ||
                previewAwaitingFreshData ||
                // TRADER cards share via live OG endpoint — snapshot blob not needed.
                // POSITION / MARKET / LEADERBOARD require a published snapshot.
                (type !== "TRADER" && !activeSnapshot)
              }
              title={
                isAnimatedTemplate
                  ? "Animated MP4 share is coming soon — use Download MP4 for now"
                  : isPublishing
                    ? "Publishing card image..."
                    : "Share to X — opens X compose with the card URL; X auto-unfurls the image after posting"
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4FF2B] px-4 py-2 text-xs font-semibold text-[#0A0A0A] transition-colors hover:bg-[#bfe827] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <XIcon className="h-3.5 w-3.5" />
              {isAnimatedTemplate ? (
                <>
                  Share
                  <span className="ml-0.5 rounded-sm bg-black/10 px-1 py-px text-[9px] uppercase tracking-wider">
                    Soon
                  </span>
                </>
              ) : isPublishing ? (
                "Publishing..."
              ) : (
                "Share"
              )}
            </button>
          </div>
        </div>

        {/* Offscreen snapshot stage — never visible, rendered at full 1200×675 */}
        <div
          aria-hidden
          className={shareCardFont.variable}
          style={{
            position: "fixed",
            left: -10000,
            top: 0,
            pointerEvents: "none",
            opacity: 0,
          }}
        >
          <div ref={containerRef}>
            {payload &&
              variants.map((variant) => (
                <div key={variant.id} data-variant-id={variant.id}>
                  <PnlCardTemplateV2
                    payload={payload}
                    variant={variant}
                    templateId={templateId}
                    timeframe={previewTimeframe}
                    customBgUrl={
                      customBg?.kind === "image" ? customBg.url : undefined
                    }
                    nicknameOverride={nickname}
                    fade={fade}
                  />
                </div>
              ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
