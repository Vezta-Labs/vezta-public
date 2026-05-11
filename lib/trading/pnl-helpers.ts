/**
 * Returns the appropriate CSS color class for a PnL value.
 * Green for profit, red for loss, muted for zero.
 */
export function getPnlColor(
  pnl: number,
): 'text-success' | 'text-destructive' | 'text-muted-foreground' {
  if (pnl > 0) return 'text-success'
  if (pnl < 0) return 'text-destructive'
  return 'text-muted-foreground'
}

/**
 * Format a PnL value and percentage for display.
 * Returns formatted text, color class, and sign prefix.
 */
export function formatPnlDisplay(
  pnl: number,
  pnlPercent: number,
): { text: string; percentText: string; color: string; sign: string } {
  const color = getPnlColor(pnl)
  const sign = pnl > 0 ? '+' : pnl < 0 ? '-' : ''
  const absValue = Math.abs(pnl)
  const text = `${sign}$${absValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const percentSign = pnlPercent > 0 ? '+' : pnlPercent < 0 ? '-' : ''
  const percentText = `${percentSign}${Math.abs(pnlPercent).toFixed(1)}%`

  return { text, percentText, color, sign }
}

/**
 * Determine if a PnL value is profitable, losing, or break-even.
 */
export function getPnlStatus(pnl: number): 'profit' | 'loss' | 'breakeven' {
  if (pnl > 0) return 'profit'
  if (pnl < 0) return 'loss'
  return 'breakeven'
}

/**
 * Format a USD value with sign for PnL context.
 * Unlike formatUsd in utils.ts, this always shows sign and 2 decimal places.
 */
export function formatPnlUsd(value: number): string {
  const sign = value > 0 ? '+' : value < 0 ? '-' : ''
  return `${sign}$${Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
