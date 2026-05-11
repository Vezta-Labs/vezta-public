"use client"

import { forwardRef } from "react"
import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { MetricVariant, PnlCardType } from "@/lib/share-card/variants"
import { CardBackground, type BgVariant } from "./card-background"
import { HeaderBar } from "./header-bar"
import { PnlPill } from "./pnl-pill"
import { StatsSection } from "./stats-section"
import { FooterRight } from "./footer-right"
import { formatHeroValue, resolveShareCardNumber } from "./hero-bar"
import { getPositionSubtitle } from "./variants/position-body"
import { getMarketSubtitle } from "./variants/market-body"
import { getTraderSubtitle } from "./variants/trader-body"
import { getLeaderboardSubtitle } from "./variants/leaderboard-body"
export interface PnlCardTemplateV2Props {
  payload: ShareCardDataResponseDto
  variant: MetricVariant
  templateId?: BgVariant
  timeframe?: string
  className?: string
  /** Skip the bg image layer (used by the live video preview where a `<video>`
   *  element renders the bg instead). Vignette + darken still render. */
  hideBgLayers?: boolean
  /** User-uploaded background image URL — overrides the variant's preset. */
  customBgUrl?: string
  /** User-typed nickname for the footer-right user pill. Empty string or
   *  undefined → user pill hidden entirely (we don't fall back to the
   *  authenticated email / displayName). */
  nicknameOverride?: string
  /** Toggle the left-side vignette gradient. Defaults to true. */
  fade?: boolean
}

const CARD_WIDTH = 1200
const CARD_HEIGHT = 675
const TITLE_MAX_CHARS = 64

function deriveCardTitle(
  type: PnlCardType,
  data: Record<string, unknown>,
  timeframe: string | undefined,
  subjectLabel: string | undefined,
): string {
  const subject = subjectLabel ?? ""
  switch (type) {
    case "POSITION":
    case "MARKET": {
      const t = (data.marketTitle ?? data.outcomeLabel ?? "") as string
      return t || `${timeframe ?? ""} PnL`.trim()
    }
    case "TRADER":
      return subject ? `${subject} · ${timeframe ?? "ALL"}` : `${timeframe ?? "ALL"} Realized PnL`
    case "LEADERBOARD":
      return `Leaderboard${timeframe ? ` · ${timeframe}` : ""}`
    default:
      return ""
  }
}

function deriveSubtitle(
  type: PnlCardType,
  data: Record<string, unknown>,
  subjectLabel?: string,
): string {
  switch (type) {
    case "POSITION":
      return getPositionSubtitle(data)
    case "MARKET":
      return getMarketSubtitle(data)
    case "TRADER":
      return getTraderSubtitle(data, subjectLabel)
    case "LEADERBOARD":
      return getLeaderboardSubtitle(data)
    default:
      return ""
  }
}

function truncate(s: string, max: number): string {
  if (!s) return s
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

function traderTimeframeLabel(tf: string | undefined): string {
  const tfNorm = (tf ?? "ALL").trim().toUpperCase()
  return tfNorm === "ALL" || tfNorm === "MAX" ? "MAX" : tfNorm
}

/** Same copy as portfolio Share card title line: `30D Realized PnL` */
function traderPortfolioPeriodLine(tf: string | undefined): string {
  return `${traderTimeframeLabel(tf)} Realized PnL`
}

type PnlData = { pnl?: number; totalPnl?: number; unrealizedPnl?: number }

function isLoss(data: Record<string, unknown>): boolean {
  const d = data as PnlData
  const pnl = d.pnl ?? d.totalPnl ?? d.unrealizedPnl
  if (typeof pnl === "number") return pnl < 0
  if (typeof pnl === "string") {
    const n = parseFloat(pnl)
    return Number.isFinite(n) && n < 0
  }
  return false
}

/**
 * 1200×675 (16:9 OG) PnL share card.
 * Rendered offscreen and snapshotted via html-to-image.
 * Layout: header (wordmark + 𝕏 handle + globe vezta.io) → divider → main
 *   (title → lime/red pill hero → 2-col stats grid) → footer-right
 *   (user-pill + qr-card + invite stack).
 * Background: 10 selectable variants via CardBackground component.
 */
export const PnlCardTemplateV2 = forwardRef<HTMLDivElement, PnlCardTemplateV2Props>(
  function PnlCardTemplateV2(
    {
      payload,
      variant,
      templateId,
      timeframe,
      className,
      hideBgLayers,
      customBgUrl,
      nicknameOverride,
      fade = true,
    },
    ref,
  ) {
    const data = (payload.data ?? {}) as Record<string, unknown>
    const heroRaw = data?.[variant.dataKey]
    const heroNum = resolveShareCardNumber(heroRaw)
    /** Pill color/sign follows the hero metric (e.g. total $ PnL), not a different field */
    const heroLoss =
      variant.kind === "money" || variant.kind === "percent"
        ? heroNum !== null && heroNum < 0
        : isLoss(data)

    const heroValue = formatHeroValue(variant.kind, heroRaw)

    const cardType = payload.variant as PnlCardType
    const bgVariant: BgVariant = templateId ?? "earth"

    const subtitle = truncate(deriveSubtitle(cardType, data, payload.subjectLabel), 56)

    // Override priority: explicit user-typed nickname (empty = hide); falls
    // back to nothing (NOT email/displayName) so identity isn't leaked by
    // default.
    const handle = nicknameOverride && nicknameOverride.trim().length > 0
      ? nicknameOverride.trim()
      : undefined

    return (
      <div
        ref={ref}
        data-pnl-card-template-v2
        className={className}
        style={{
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          // Transparent root when caller wraps the template over an external
          // bg element (live <video> preview); solid black otherwise so the
          // offscreen snapshot has a defined backdrop.
          backgroundColor: hideBgLayers ? "transparent" : "#000000",
          color: "#FFFFFF",
          fontFamily: "'Space Grotesk', sans-serif",
          position: "relative",
          overflow: "hidden",
          isolation: "isolate",
        }}
      >
        <CardBackground
          variant={bgVariant}
          hideBgLayers={hideBgLayers}
          customBgUrl={customBgUrl}
          fade={fade}
        />

        {/* Frame inset */}
        <div
          style={{
            position: "absolute",
            inset: "40px 46px",
            zIndex: 5,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <HeaderBar />

          {/* Main */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 24,
              paddingTop: 16,
              maxWidth: 760,
            }}
          >
            {cardType === "TRADER" && payload.subjectLabel?.trim() ? (() => {
                const label = payload.subjectLabel!.trim()
                const isAddress = /^0x[0-9a-fA-F]/.test(label)
                return (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    fontFamily:
                      "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
                    fontWeight: 700,
                    fontSize: isAddress ? 24 : 46,
                    letterSpacing: "-0.03em",
                    color: "#FFFFFF",
                    lineHeight: 1.08,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {truncate(label, TITLE_MAX_CHARS)}
                </div>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 600,
                    fontSize: 36,
                    letterSpacing: "-0.04em",
                    color: "rgba(255, 255, 255, 0.52)",
                    lineHeight: 1.05,
                  }}
                >
                  {traderPortfolioPeriodLine(timeframe)}
                </div>
              </div>
            )})() : (
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 700,
                  fontSize: 36,
                  letterSpacing: "-0.04em",
                  color: "#FFFFFF",
                  lineHeight: 1.05,
                }}
              >
                {truncate(
                  deriveCardTitle(cardType, data, timeframe, payload.subjectLabel),
                  TITLE_MAX_CHARS,
                )}
              </div>
            )}

            <PnlPill value={heroValue} loss={heroLoss} />

            <StatsSection type={cardType} data={data} />

            {subtitle && (
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 14,
                  fontWeight: 500,
                  color: "#9CA3AF",
                  letterSpacing: "-0.01em",
                  lineHeight: 1.3,
                  marginTop: -4,
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <FooterRight handle={handle} referralCode={payload.referralCode} />
      </div>
    )
  },
)
