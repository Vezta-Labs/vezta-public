// PNL time-series data for wallet tracker chart

export interface PnlChartPoint {
  label: string
  value: number
}

export type PnlPeriod = "1d" | "7d" | "30d" | "Max"

function seededRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function generatePnlTimeSeries(period: PnlPeriod, seed = 42): PnlChartPoint[] {
  const rand = seededRandom(seed)
  const data: PnlChartPoint[] = []

  const configs: Record<PnlPeriod, { count: number; labels: (i: number) => string }> = {
    "1d": {
      count: 24,
      labels: (i) => `${i.toString().padStart(2, "0")}:00`,
    },
    "7d": {
      count: 7,
      labels: (i) => {
        const d = new Date()
        d.setDate(d.getDate() - (6 - i))
        return d.toLocaleDateString("en-US", { weekday: "short" })
      },
    },
    "30d": {
      count: 30,
      labels: (i) => {
        const d = new Date()
        d.setDate(d.getDate() - (29 - i))
        return `${d.getMonth() + 1}/${d.getDate()}`
      },
    },
    Max: {
      count: 12,
      labels: (i) => {
        const d = new Date()
        d.setMonth(d.getMonth() - (11 - i))
        return d.toLocaleDateString("en-US", { month: "short" })
      },
    },
  }

  const { count, labels } = configs[period]
  let value = 200 + rand() * 300

  for (let i = 0; i < count; i++) {
    const drift = (rand() - 0.4) * 150
    value = Math.max(50, value + drift)
    data.push({
      label: labels(i),
      value: Math.round(value),
    })
  }

  return data
}
