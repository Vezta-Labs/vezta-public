// Portfolio-specific mock data (chart time-series, PnL calendar)

export interface PortfolioChartPoint {
  date: string
  value: number
}

function seededRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function generatePortfolioTimeSeries(days: number, seed = 42): PortfolioChartPoint[] {
  const rand = seededRandom(seed)
  const now = new Date()
  const data: PortfolioChartPoint[] = []
  let value = 10200

  for (let i = days; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const drift = (rand() - 0.45) * 300
    value = Math.max(8000, value + drift)
    data.push({
      date: date.toISOString().slice(0, 10),
      value: Math.round(value),
    })
  }

  // Ensure final value is near our target
  data[data.length - 1].value = 12847
  return data
}

export interface DailyPnl {
  date: string
  pnl: number
  trades: number
}

export function generatePnlCalendar(seed = 99): DailyPnl[] {
  const rand = seededRandom(seed)
  const now = new Date()
  const data: DailyPnl[] = []

  for (let i = 29; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const hasTrades = rand() > 0.25
    if (hasTrades) {
      const pnl = Math.round((rand() - 0.4) * 800)
      const trades = Math.max(1, Math.round(rand() * 12))
      data.push({
        date: date.toISOString().slice(0, 10),
        pnl,
        trades,
      })
    } else {
      data.push({
        date: date.toISOString().slice(0, 10),
        pnl: 0,
        trades: 0,
      })
    }
  }

  return data
}

export const PORTFOLIO_TIMEFRAMES = ['1D', '1W', '1M', '3M', 'ALL'] as const
export type PortfolioTimeframe = (typeof PORTFOLIO_TIMEFRAMES)[number]

export const portfolioStats = {
  totalValue: 12847,
  availableBalance: 2467.80,
  totalPnl: 2156,
  totalPnlPercent: 20.2,
  todayPnl: 342,
  winRate: 63.2,
  totalTrades: 847,
  activePositions: 9,
  bestTrade: 1240,
}
