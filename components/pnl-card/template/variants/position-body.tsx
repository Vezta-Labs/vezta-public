interface PositionData {
  side?: string
  marketTitle?: string
  outcomeLabel?: string
}

/**
 * Subtitle for POSITION cards. Title carries `marketTitle`, the YES/NO
 * side now renders as a colored badge next to the Shares stat, so the
 * subtitle is only used for an `outcomeLabel` that differs from the title
 * (e.g. compound markets where the position is a specific outcome).
 */
export function getPositionSubtitle(data: Record<string, unknown>): string {
  const d = data as PositionData
  const outcome = typeof d.outcomeLabel === "string" ? d.outcomeLabel : ""
  if (outcome && outcome !== d.marketTitle) return outcome
  return ""
}
