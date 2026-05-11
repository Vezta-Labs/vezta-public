import type { LeaderboardTrader } from '@/lib/types/leaderboard'

const names = [
  'CryptoWhale', 'DegenKing', 'PredictorX', 'MarketSage', 'AlphaHunter',
  'SharpTrader', 'OracleVault', 'NeonTrader', 'QuantDegen', 'BasedPredictor',
  'SigmaCapital', 'DeltaTrader', 'GammaFlow', 'ThetaVault', 'VegaProtocol',
  'RhoCapital', 'KappaTrader', 'LambdaFund', 'ZetaAlpha', 'EtaHedge',
  'IotaTrader', 'MuCapital', 'NuTrading', 'XiProtocol', 'OmicronFund',
  'PiTrader', 'TauCapital', 'UpsilonFi', 'PhiTrader', 'ChiCapital',
  'PsiProtocol', 'OmegaFund', 'AxelTrader', 'BlitzCap', 'CometTrader',
  'DriftProtocol', 'EchoCapital', 'FluxTrader', 'GlitchFund', 'HexCapital',
  'ImpulseTrader', 'JoltCapital', 'KineticFund', 'LunarTrader', 'MaverickCap',
  'NexusTrader', 'OrbitalFund', 'PulseCapital', 'QuasarTrader', 'RiftProtocol',
]

function genAddress(i: number): string {
  const hex = (i * 7919 + 42).toString(16).padStart(8, '0')
  return `0x${hex}${'a'.repeat(32)}`.slice(0, 42)
}

export const mockLeaderboard: LeaderboardTrader[] = names.map((name, i) => {
  const rank = i + 1
  const basePnl = 120000 - rank * 2200 + (rank < 5 ? 15000 : 0)
  const pnl = Math.round(basePnl + (rank % 3 === 0 ? -rank * 500 : rank * 300))
  const roi = Math.round((pnl / (20000 + rank * 1000)) * 10000) / 100
  const winRate = Math.max(42, Math.min(78, 75 - rank * 0.5 + (rank % 4 === 0 ? 5 : -2)))
  const volume = Math.round(500000 - rank * 8000 + (rank < 10 ? 100000 : 0))
  const trades = Math.round(800 - rank * 12 + (rank % 5 === 0 ? 50 : 0))
  const bestTrade = Math.round(pnl * 0.35 + (rank < 3 ? 5000 : 0))
  const streak = Math.max(0, Math.round(15 - rank * 0.3))

  return {
    rank,
    address: genAddress(i),
    displayName: name,
    avatarUrl: `/cover/${(i % 5) + 1}.png`,
    pnl,
    roi,
    winRate: Math.round(winRate * 10) / 10,
    volume,
    trades,
    bestTrade,
    streak,
    sparklineData: Array.from({ length: 20 }, (_, j) => pnl * (0.3 + j * 0.035) + (j % 3 === 0 ? rank * 100 : -rank * 50)),
    avgEntry: Math.round((40 + rank * 0.5) * 100) / 10000,
    avgTrade: trades > 0 ? Math.round(volume / trades) : 0,
    sharpeRatio: Math.round((2.5 - rank * 0.04) * 100) / 100,
  }
})
