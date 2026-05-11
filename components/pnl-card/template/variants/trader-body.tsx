import { shortenAddress } from "@/lib/utils"

interface TraderData {
  subjectAddress?: string
}

export function getTraderSubtitle(
  data: Record<string, unknown>,
  subjectLabel?: string,
): string {
  // Title line is already `${subjectLabel} · ${timeframe}` — don't repeat the handle under stats.
  if (subjectLabel?.trim()) return ""
  const d = data as TraderData
  if (typeof d.subjectAddress === "string" && d.subjectAddress.length > 10) {
    return shortenAddress(d.subjectAddress)
  }
  return d.subjectAddress ?? ""
}
