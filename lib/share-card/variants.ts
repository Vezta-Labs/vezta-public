export type VariantKind =
  | 'money'
  | 'percent'
  | 'winRate'
  | 'count'
  | 'text'
  | 'price'

export interface MetricVariant {
  id: string
  label: string   // shown under thumbnail
  kind: VariantKind
  // dataKey: which field from the /share-card/data response this variant's hero number comes from
  dataKey: string
}

export type PnlCardType = 'POSITION' | 'MARKET' | 'TRADER' | 'LEADERBOARD' | 'HOLDINGS' | 'ACTIVITY'

export const VARIANTS_BY_TYPE: Record<PnlCardType, readonly MetricVariant[]> = {
  POSITION: [
    { id: 'pnl_usd',     label: 'PnL $',   kind: 'money',   dataKey: 'pnl' },
    { id: 'pnl_percent', label: 'PnL %',   kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'roi',         label: 'ROI',     kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'entry',       label: 'Entry',   kind: 'price',   dataKey: 'entryPrice' },
    { id: 'current',     label: 'Current', kind: 'price',   dataKey: 'currentPrice' },
  ],
  MARKET: [
    { id: 'pnl_usd',     label: 'PnL $',       kind: 'money',   dataKey: 'pnl' },
    { id: 'pnl_percent', label: 'PnL %',       kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'avg_entry',   label: 'Avg Entry',   kind: 'price',   dataKey: 'avgEntry' },
    { id: 'bought',      label: 'Total Bought', kind: 'money',  dataKey: 'totalSpent' },
    { id: 'sold',        label: 'Total Sold',   kind: 'money',  dataKey: 'totalReceived' },
  ],
  TRADER: [
    { id: 'pnl_usd',     label: 'PnL $',       kind: 'money',   dataKey: 'totalPnl' },
    { id: 'pnl_percent', label: 'PnL %',       kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'win_rate',    label: 'Win Rate',    kind: 'winRate', dataKey: 'winRate' },
    { id: 'trade_count', label: 'Trades',      kind: 'count',   dataKey: 'tradeCount' },
    { id: 'best',        label: 'Best Market', kind: 'text',    dataKey: 'bestMarketTitle' },
  ],
  LEADERBOARD: [
    { id: 'rank',   label: 'Rank',   kind: 'count',   dataKey: 'rank' },
    { id: 'pnl',    label: 'PnL',    kind: 'money',   dataKey: 'pnl' },
    { id: 'roi',    label: 'ROI',    kind: 'percent', dataKey: 'roi' },
    { id: 'volume', label: 'Volume', kind: 'money',   dataKey: 'volumeTraded' },
  ],
  HOLDINGS: [
    { id: 'pnl_usd',     label: 'PnL $',       kind: 'money',   dataKey: 'totalPnl' },
    { id: 'pnl_percent', label: 'PnL %',       kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'win_rate',    label: 'Win Rate',    kind: 'winRate', dataKey: 'winRate' },
    { id: 'trade_count', label: 'Trades',      kind: 'count',   dataKey: 'tradeCount' },
    { id: 'best',        label: 'Best Market', kind: 'text',    dataKey: 'bestMarketTitle' },
  ],
  ACTIVITY: [
    { id: 'pnl_usd',     label: 'PnL $',       kind: 'money',   dataKey: 'totalPnl' },
    { id: 'pnl_percent', label: 'PnL %',       kind: 'percent', dataKey: 'pnlPercent' },
    { id: 'win_rate',    label: 'Win Rate',    kind: 'winRate', dataKey: 'winRate' },
    { id: 'trade_count', label: 'Trades',      kind: 'count',   dataKey: 'tradeCount' },
    { id: 'best',        label: 'Best Market', kind: 'text',    dataKey: 'bestMarketTitle' },
  ],
} as const
