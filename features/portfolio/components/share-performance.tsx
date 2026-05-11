"use client"

import { useState } from "react"
import { Share2 } from "lucide-react"
import { XIcon } from "@/components/icons/x-icon"
import { useAuth } from "@/providers/auth-provider"
import { useGetShareCardData } from "@/lib/api/gen/hooks/shareCardController/useGetShareCardData"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { GetShareCardDataQueryParams } from "@/lib/api/gen/models/GetShareCardData"
import { VARIANTS_BY_TYPE } from "@/lib/share-card/variants"
import { LiveCardPreview } from "@/components/pnl-card/live-card-preview"
import { PnlCardModalV2 } from "@/components/pnl-card/pnl-card-modal.v2"

/**
 * Portfolio sidebar Share Performance card. Embeds the actual `LiveCardPreview`
 * with the default `earth` template so the user sees a 1:1 match of what
 * they're about to share — clicking Share opens the full modal where they can
 * pick a different background, format (image/video), timeframe.
 */
export function SharePerformance() {
  const { user } = useAuth()
  const walletAddress = user?.walletAddress ?? ""
  const [modalOpen, setModalOpen] = useState(false)

  // Same query params the modal uses for its initial render — TRADER variant,
  // 30D timeframe, optionally pinned to the user's own wallet so backend
  // resolves their identity even when the auth-context happens to lag.
  const queryParams: GetShareCardDataQueryParams = {
    type: "TRADER",
    timeframe: "30D",
    ...(walletAddress ? { subjectAddress: walletAddress } : {}),
  }
  const dataQuery = useGetShareCardData(queryParams, {
    query: { placeholderData: (prev: unknown) => prev },
  })
  const payload = dataQuery.data as ShareCardDataResponseDto | undefined
  const variants = VARIANTS_BY_TYPE.TRADER
  const activeVariant = variants[0]

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Share2 className="h-4 w-4 text-muted-foreground" />
        <span className="font-display text-sm font-semibold text-foreground">
          Share Performance
        </span>
      </div>

      {/* Share card preview — uses the first / default `earth` template so the
          sidebar shows exactly what gets shared on click. */}
      <LiveCardPreview
        payload={payload}
        variant={activeVariant}
        templateId="earth"
        format="image"
        timeframe="30D"
        nicknameOverride={user?.displayName?.trim() || undefined}
        className="rounded-md"
      />

      {/* Action button — opens the unified PnL share modal */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-black transition-colors hover:bg-primary/90"
      >
        <XIcon className="h-3.5 w-3.5" />
        <span className="font-display text-[13px] font-semibold">Share</span>
      </button>

      {modalOpen && (
        <PnlCardModalV2
          open={modalOpen}
          onOpenChange={setModalOpen}
          initial={{
            type: "TRADER",
            timeframe: "30D",
            ...(walletAddress ? { subjectAddress: walletAddress } : {}),
            defaultNickname: user?.displayName?.trim() || undefined,
          }}
          title="Share PnL"
        />
      )}
    </div>
  )
}
