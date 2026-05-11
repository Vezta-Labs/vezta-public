import type { ShareCardDataResponseDto } from "@/lib/api/gen/models/ShareCardDataResponseDto"
import type { TraderCardDataDto } from "@/lib/api/gen/models/TraderCardDataDto"
import type { TraderProfileResponseDto } from "@/lib/api/gen/models/TraderProfileResponseDto"
import { shortenAddress } from "@/lib/utils"

type TraderTf = TraderCardDataDto["timeframe"]

function winRateFraction(points: number): number {
  if (!Number.isFinite(points)) return 0
  if (points >= 0 && points <= 1) return points
  return Math.min(Math.max(points / 100, 0), 1)
}

/**
 * Build the client-side TRADER share payload from `GET /leaderboard/:address`
 * data already loaded for the chart window.
 *
 * Uses the backend's pre-computed fields directly — profile.roi is the PnL
 * percentage and profile.winRate is the win rate. No client-side recomputation
 * needed (the chart-delta approach was inconsistent with the backend formulas).
 */
export function traderSharePayloadFromProfile(
  profile: TraderProfileResponseDto,
  timeframe: TraderTf,
  opts?: { subjectLabel?: string },
): ShareCardDataResponseDto {
  const totalPnl = Number.isFinite(profile.pnl) ? profile.pnl : 0
  const pnlPercent = Number.isFinite(profile.roi) ? profile.roi : 0

  const tradeCount =
    Number.isFinite(profile.tradeCount) && profile.tradeCount >= 0
      ? profile.tradeCount
      : profile.totalTrades ?? 0

  const data: TraderCardDataDto = {
    timeframe,
    totalPnl,
    pnlPercent,
    tradeCount,
    winRate: winRateFraction(profile.winRate ?? 0),
  }

  // Polymarket returns `{address}-{timestamp}` as displayName for traders
  // without a custom handle. Treat that as "no display name".
  const rawDisplayName = profile.displayName?.trim()
  const looksLikeRawAddress =
    rawDisplayName &&
    /^0x[0-9a-fA-F]{40}-\d+$/.test(rawDisplayName)

  const label =
    opts?.subjectLabel?.trim() ||
    (looksLikeRawAddress ? undefined : rawDisplayName) ||
    shortenAddress(profile.address)

  return {
    variant: "TRADER",
    data,
    tier: "NEUTRAL",
    tierCopy: { clean: "", meme: "" },
    tierAccentColor: "#9CA3AF",
    subjectLabel: label,
    isOtherSubject: false,
  }
}
