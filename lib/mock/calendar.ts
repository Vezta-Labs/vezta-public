export interface CalendarResolution {
  date: string
  count: number
  volume: number
}

export const mockCalendarResolutions: CalendarResolution[] = [
  { date: "2026-03-10", count: 3, volume: 1_200_000 },
  { date: "2026-03-15", count: 5, volume: 3_400_000 },
  { date: "2026-03-24", count: 2, volume: 800_000 },
  { date: "2026-03-28", count: 8, volume: 12_500_000 },
]

export const mockUpcomingResolutions = [
  {
    id: "1",
    title: "Will BTC hit $100K by March?",
    date: "2026-03-10",
    volume: 28_000_000,
    yesProb: 0.68,
    source: "polymarket" as const,
  },
  {
    id: "2",
    title: "Fed Rate Cut Decision — March Meeting",
    date: "2026-03-15",
    volume: 12_000_000,
    yesProb: 0.15,
    source: "kalshi" as const,
  },
  {
    id: "3",
    title: "Apple Spring Product Event",
    date: "2026-03-24",
    volume: 8_000_000,
    yesProb: 0.92,
    source: "polymarket" as const,
  },
  {
    id: "4",
    title: "Will Solana ATH by Q1 2026?",
    date: "2026-03-28",
    volume: 44_200_000,
    yesProb: 0.89,
    source: "polymarket" as const,
  },
]
