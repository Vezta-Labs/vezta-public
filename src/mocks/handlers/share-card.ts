import { http, HttpResponse } from 'msw'
import type {
  Background,
  GeneratePnlCardResponse,
  PnlCardStatus,
} from '@/lib/api/pnl-card-types'
import type { ShareCardDataResponseDto } from '@/lib/api/gen/models/ShareCardDataResponseDto'
import type { PublishShareCardResponseDto } from '@/lib/api/gen/models/PublishShareCardResponseDto'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// 1x1 transparent PNG — tiny valid base64 payload so the preview pane can render.
const PLACEHOLDER_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

// Maps position IDs from the portfolio mock data to their actual market data
// so share cards show the correct market title / side / entry for each position.
interface PositionMockDatum {
  marketTitle: string
  side: 'yes' | 'no'
  shares: number
  entryPrice: number
  currentPrice: number
  unrealizedPnl?: number
  realizedPnl?: number
}
const POSITION_LOOKUP: Record<string, PositionMockDatum> = {
  // --- Open positions (pos-XXX) from portfolio mock ---
  'pos-001': { marketTitle: 'Will Trump win the 2028 Presidential Election?', side: 'yes', shares: 2400, entryPrice: 0.38, currentPrice: 0.42, unrealizedPnl: 96 },
  'pos-002': { marketTitle: 'Ethereum staking ETF approved by SEC in 2026?', side: 'yes', shares: 1500, entryPrice: 0.52, currentPrice: 0.65, unrealizedPnl: 195 },
  'pos-003': { marketTitle: 'Solana above $500 by mid-2026?', side: 'no', shares: 800, entryPrice: 0.78, currentPrice: 0.82, unrealizedPnl: -32 },
  'pos-004': { marketTitle: 'Bitcoin above $150K by December 2026?', side: 'yes', shares: 3200, entryPrice: 0.35, currentPrice: 0.31, unrealizedPnl: -128 },
  'pos-005': { marketTitle: 'GTA 6 released before October 2026?', side: 'yes', shares: 1000, entryPrice: 0.58, currentPrice: 0.62, unrealizedPnl: 40 },
  'pos-006': { marketTitle: 'Ukraine-Russia ceasefire by mid-2026?', side: 'no', shares: 1800, entryPrice: 0.62, currentPrice: 0.66, unrealizedPnl: 72 },
  'pos-007': { marketTitle: 'NVIDIA stock above $200 by June 2026?', side: 'yes', shares: 500, entryPrice: 0.65, currentPrice: 0.71, unrealizedPnl: 30 },
  'pos-008': { marketTitle: 'Fed cuts rates at March 2026 FOMC meeting?', side: 'yes', shares: 2000, entryPrice: 0.48, currentPrice: 0.55, unrealizedPnl: 140 },
  'pos-009': { marketTitle: 'XRP spot ETF approved by SEC in 2026?', side: 'no', shares: 1200, entryPrice: 0.58, currentPrice: 0.53, unrealizedPnl: -60 },
  // --- Resolved positions (res-XXX) from portfolio mock ---
  'res-001': { marketTitle: 'Bitcoin above $100K by January 2026?', side: 'yes', shares: 2000, entryPrice: 0.72, currentPrice: 0.72, realizedPnl: 560 },
  'res-002': { marketTitle: 'Democrats win 2025 Virginia governor race?', side: 'no', shares: 1500, entryPrice: 0.45, currentPrice: 0.45, realizedPnl: 825 },
  'res-003': { marketTitle: 'SpaceX catches Starship booster on 2nd attempt?', side: 'yes', shares: 800, entryPrice: 0.61, currentPrice: 0.61, realizedPnl: -488 },
  'res-004': { marketTitle: 'Ethereum above $5K by end of 2025?', side: 'yes', shares: 3000, entryPrice: 0.42, currentPrice: 0.42, realizedPnl: 1740 },
  'res-005': { marketTitle: 'Lakers make 2025 NBA Playoffs?', side: 'yes', shares: 1200, entryPrice: 0.55, currentPrice: 0.55, realizedPnl: 540 },
  'res-006': { marketTitle: 'Fed pauses rates at December 2025 meeting?', side: 'no', shares: 500, entryPrice: 0.30, currentPrice: 0.30, realizedPnl: -150 },
  'res-007': { marketTitle: 'Solana flips Ethereum in daily DEX volume by 2025?', side: 'yes', shares: 1800, entryPrice: 0.25, currentPrice: 0.25, realizedPnl: 1350 },
  'res-008': { marketTitle: 'GTA 6 trailer before June 2025?', side: 'yes', shares: 600, entryPrice: 0.88, currentPrice: 0.88, realizedPnl: 72 },
}

const presetBackgrounds: Background[] = [
  {
    id: 'bg-preset-1',
    type: 'PRESET',
    imageUrl: '/cover/1.png',
    thumbnailUrl: '/cover/1.png',
    status: 'ACTIVE',
    sizeBytes: 180000,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'bg-preset-2',
    type: 'PRESET',
    imageUrl: '/cover/2.png',
    thumbnailUrl: '/cover/2.png',
    status: 'ACTIVE',
    sizeBytes: 180000,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'bg-preset-3',
    type: 'PRESET',
    imageUrl: '/cover/3.png',
    thumbnailUrl: '/cover/3.png',
    status: 'ACTIVE',
    sizeBytes: 180000,
    createdAt: new Date().toISOString(),
  },
]

export const shareCardHandlers = [
  // v2 client-rendered share card endpoints — MUST come before
  // GET /share-card/:jobId so the literal /data path takes precedence
  // over the :jobId wildcard.
  http.get(`${BASE_URL}/share-card/data`, ({ request }) => {
    const url = new URL(request.url)
    const type = (url.searchParams.get('type') ?? 'TRADER') as ShareCardDataResponseDto['variant']
    const timeframe = (url.searchParams.get('timeframe') ?? '30D') as string
    const positionId = url.searchParams.get('positionId') ?? undefined

    const isTrader = type === 'TRADER'
    const isPosition = type === 'POSITION'
    const isMarket = type === 'MARKET'

    // --- Use actual mock position data when available ---
    const known = positionId ? POSITION_LOOKUP[positionId] : undefined
    const posMarketTitle = known?.marketTitle
      ?? `Position ${positionId ?? 'Unknown'}`
    const posSide = (known?.side ?? 'yes').toUpperCase()
    const posShares = known?.shares ?? 1000
    const posEntry = known?.entryPrice ?? 0.50
    const posCurrent = known?.currentPrice ?? posEntry
    const posPnl = known?.realizedPnl ?? known?.unrealizedPnl ?? (posShares * (posCurrent - posEntry))
    const posValue = posShares * posCurrent

    // Timeframe scaling
    const tfScale: Record<string, number> = { '1D': 0.04, '7D': 0.18, '30D': 0.55, ALL: 1.0 }
    const scale = tfScale[timeframe] ?? tfScale['30D']

    const timeframePnlData: Record<string, { totalPnl: number; pnlPercent: number; tradeCount: number; winRate: number }> = {
      '1D':  { totalPnl: 342.00,  pnlPercent: 0.027, tradeCount: 18, winRate: 0.556 },
      '7D':  { totalPnl: 892.00,  pnlPercent: 0.075, tradeCount: 94, winRate: 0.585 },
      '30D': { totalPnl: 2156.00, pnlPercent: 0.202, tradeCount: 287, winRate: 0.632 },
      ALL:   { totalPnl: 2156.00, pnlPercent: 0.202, tradeCount: 847, winRate: 0.632 },
    }
    const tfPnl = timeframePnlData[timeframe] ?? timeframePnlData['30D']

    const response: ShareCardDataResponseDto = {
      variant: type,
      data: {
        // TRADER fields
        timeframe: timeframe as '1D' | '7D' | '30D' | 'ALL',
        totalPnl: isTrader ? tfPnl.totalPnl : Math.round(posPnl * scale * 100) / 100,
        pnlPercent: isTrader ? tfPnl.pnlPercent : Math.round(((posCurrent - posEntry) / posEntry) * scale * 10000) / 100,
        tradeCount: isTrader ? tfPnl.tradeCount : Math.max(1, Math.round(scale * 20)),
        winRate: isTrader ? tfPnl.winRate : 0.55 + (Math.abs(posPnl) > 500 ? 0.15 : 0.02),
        bestMarketTitle: isTrader
          ? 'Solana flips Ethereum in daily DEX volume'
          : posMarketTitle,
        bestMarketPnl: isTrader ? 1350 : Math.round(posPnl * 0.7),
        worstMarketTitle: isTrader
          ? 'SpaceX catches Starship booster'
          : 'Unknown market',
        worstMarketPnl: isTrader ? -488 : -Math.round(Math.abs(posPnl) * 0.3),
        totalProfit: isTrader ? Math.round(tfPnl.totalPnl * 1.98) : Math.round(Math.max(0, posPnl) * 1.2),
        totalLoss: isTrader ? Math.round(-tfPnl.totalPnl * 0.98) : -Math.round(Math.max(0, -posPnl) * 1.2),
        profitDays: isTrader ? 19 : Math.max(1, Math.round(scale * 15)),
        lossDays: isTrader ? 11 : Math.round(scale * 8),
        // Position / Market fields
        pnl: Math.round(posPnl * scale * 100) / 100,
        roi: Math.round(((posCurrent - posEntry) / posEntry) * 10000) / 100,
        entryPrice: posEntry,
        currentPrice: posCurrent,
        totalBought: Math.round(posValue * 0.6),
        totalSold: Math.round(posValue * 0.4),
        totalValue: posValue,
        totalUnrealizedPnl: posPnl,
        unrealizedPnl: posPnl,
        topHoldings: [
          { marketTitle: posMarketTitle, value: Math.round(posValue * 0.5), pnl: Math.round(posPnl * 0.6) },
        ],
        recentTrades: [
          { marketTitle: posMarketTitle, side: posSide, pnl: Math.round(posPnl * 0.4) },
        ],
        rank: 7,
        volume: 120000,
        shares: isPosition ? posShares : undefined,
        side: isPosition ? posSide : undefined,
        marketTitle: isPosition || isMarket ? posMarketTitle : undefined,
      } as unknown as ShareCardDataResponseDto['data'],
      tier: posPnl > 500 ? 'STRONG' : posPnl > 0 ? 'SOLID' : 'ROUGH',
      tierCopy: {
        clean: posPnl > 0 ? 'Strong call — ride it out' : 'Tough market — on to the next',
        meme: posPnl > 0 ? 'WAGMI' : 'NGMI',
      },
      tierAccentColor: posPnl > 0 ? '#D4FF2B' : '#EF4444',
      isOtherSubject: false,
      callerHandle: 'TestTrader',
      subjectLabel: isTrader ? undefined : posMarketTitle.slice(0, 40),
      referralCode: 'ABC123',
    }
    return HttpResponse.json(response)
  }),

  http.post(`${BASE_URL}/share-card/generate`, async () => {
    const response: GeneratePnlCardResponse = {
      jobId: `job-${Math.random().toString(36).slice(2, 10)}`,
      status: 'processing',
    }
    return HttpResponse.json(response)
  }),

  http.get(`${BASE_URL}/share-card/:jobId`, ({ params }) => {
    const status: PnlCardStatus = {
      jobId: String(params.jobId),
      status: 'completed',
      imageData: PLACEHOLDER_PNG,
      publicSlug: `slug-${String(params.jobId).slice(-4)}`,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }
    return HttpResponse.json(status)
  }),

  http.get(`${BASE_URL}/share-card/background/presets`, () =>
    HttpResponse.json({ items: presetBackgrounds, total: presetBackgrounds.length }),
  ),

  http.get(`${BASE_URL}/share-card/background/mine`, () =>
    HttpResponse.json({ items: [], total: 0 }),
  ),

  http.post(`${BASE_URL}/share-card/background/upload`, () => {
    const bg: Background = {
      id: `bg-user-${Math.random().toString(36).slice(2, 8)}`,
      type: 'USER',
      imageUrl: '/cover/1.png',
      thumbnailUrl: '/cover/1.png',
      status: 'PENDING_REVIEW',
      sizeBytes: 240000,
      createdAt: new Date().toISOString(),
    }
    return HttpResponse.json(bg)
  }),

  http.post(`${BASE_URL}/share-card/publish`, () => {
    const slug = `pub-${Math.random().toString(36).slice(2, 10)}`
    const response: PublishShareCardResponseDto = {
      publicSlug: slug,
      publicUrl: `https://vezta.io/card/${slug}`,
      imageUrl: `https://cdn.vezta.io/cards/${slug}.png`,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }
    return HttpResponse.json(response)
  }),

]
