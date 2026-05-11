/**
 * Subtitle for MARKET cards. The card title already renders `marketTitle`,
 * so returning it again would duplicate the heading. Leave empty until we
 * have a distinct second-line metric (e.g. resolution date, category) to
 * surface here.
 */
export function getMarketSubtitle(_data: Record<string, unknown>): string {
  return ""
}
