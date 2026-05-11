/**
 * Generate realistic probability time-series data for charts.
 * Uses a random walk with mean reversion.
 */
export function generateProbabilityTimeSeries(
  baseProb: number,
  volatility: number,
  points: number,
  seed?: number
): number[] {
  let s = seed ?? Math.floor(baseProb * 10000)
  function pseudoRandom() {
    s = (s * 16807 + 0) % 2147483647
    return (s - 1) / 2147483646
  }

  const data: number[] = [baseProb]
  let current = baseProb

  for (let i = 1; i < points; i++) {
    const drift = (baseProb - current) * 0.05
    const shock = (pseudoRandom() - 0.5) * volatility
    current = current + drift + shock
    current = Math.max(0.01, Math.min(0.99, current))
    data.push(Math.round(current * 1000) / 1000)
  }

  return data
}

/**
 * Generate sparkline data (24 points) for a market card.
 */
export function generateSparkline(baseProb: number, volatility: number = 0.03, seed?: number): number[] {
  return generateProbabilityTimeSeries(baseProb, volatility, 24, seed)
}

/**
 * Chart time-series with timestamps for different timeframes.
 */
export interface ChartPoint {
  time: number
  value: number
}

export function generateChartData(
  baseProb: number,
  volatility: number,
  timeframe: string
): ChartPoint[] {
  const now = Date.now()
  const configs: Record<string, { points: number; intervalMs: number }> = {
    '1m': { points: 360, intervalMs: 60 * 1000 },
    '3m': { points: 360, intervalMs: 3 * 60 * 1000 },
    '5m': { points: 288, intervalMs: 5 * 60 * 1000 },
    '15m': { points: 288, intervalMs: 15 * 60 * 1000 },
    '30m': { points: 336, intervalMs: 30 * 60 * 1000 },
    '1H': { points: 336, intervalMs: 60 * 60 * 1000 },
    '4H': { points: 300, intervalMs: 4 * 60 * 60 * 1000 },
    '6H': { points: 300, intervalMs: 6 * 60 * 60 * 1000 },
    '12H': { points: 300, intervalMs: 12 * 60 * 60 * 1000 },
    '24H': { points: 300, intervalMs: 24 * 60 * 60 * 1000 },
    '1D': { points: 300, intervalMs: 24 * 60 * 60 * 1000 },
  }

  const config = configs[timeframe] ?? configs['15m']
  const values = generateProbabilityTimeSeries(baseProb, volatility, config.points)

  return values.map((v, i) => ({
    time: now - (config.points - i) * config.intervalMs,
    value: v,
  }))
}

export interface OhlcPoint {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export function generateOhlcData(
  baseProb: number,
  volatility: number,
  timeframe: string
): OhlcPoint[] {
  const lineData = generateChartData(baseProb, volatility, timeframe)
  // Group consecutive line points into candles (4 points per candle)
  const candles: OhlcPoint[] = []
  const groupSize = 4
  for (let i = 0; i < lineData.length; i += groupSize) {
    const group = lineData.slice(i, i + groupSize)
    if (group.length === 0) break
    const open = group[0].value
    const close = group[group.length - 1].value
    const high = Math.max(...group.map((g) => g.value)) + Math.random() * volatility * 0.3
    const low = Math.min(...group.map((g) => g.value)) - Math.random() * volatility * 0.3
    candles.push({
      time: group[0].time,
      open,
      high: Math.min(0.99, high),
      low: Math.max(0.01, low),
      close,
      volume: Math.floor(Math.random() * 50000) + 5000,
    })
  }
  return candles
}
