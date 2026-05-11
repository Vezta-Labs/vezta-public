import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

export const rewardsHandlers = [
  // Validate access key
  http.post(`${BASE_URL}/auth/validate-key`, async ({ request }) => {
    const body = (await request.json()) as { accessKey: string }
    if (body.accessKey === 'VALIDKY') {
      return HttpResponse.json({ valid: true })
    }
    return HttpResponse.json({ valid: false }, { status: 400 })
  }),

  // Get rewards dashboard
  http.get(`${BASE_URL}/rewards`, () => {
    return HttpResponse.json({
      points: 12450,
      tier: 'silver',
      tierProgress: 0.62,
      nextTierPoints: 20000,
      referralCode: 'VEZTA-X7K9',
      referralCount: 14,
      referralEarnings: 1840,
      dailyStreak: 7,
      currentStreak: 7,
      longestStreak: 14,
      streakMilestones: [3, 7, 14, 30],
      feeTier: {
        name: 'Silver',
        discount: 10,
        feeRate: 0.00855,
        nextTier: 'Gold',
        volumeNeeded: 100000,
      },
      missions: [
        {
          id: 'mis-001',
          title: 'Daily Login',
          description: 'Log in to Vezta Terminal',
          reward: 50,
          progress: 1,
          target: 1,
          completed: true,
          type: 'daily',
          icon: 'log-in',
        },
        {
          id: 'mis-002',
          title: 'Place a Trade',
          description: 'Place at least 1 trade today',
          reward: 100,
          progress: 0,
          target: 1,
          completed: false,
          type: 'daily',
          icon: 'arrow-right-left',
        },
      ],
      accessKeyCount: 3,
      userType: 'general',
      referralRates: { layer1: 0.2, layer2: 0.03, layer3: 0.02 },
      referralVolumeTier: { tier: 1, volume: 4200, nextTierAt: 10000 },
      accessKeyEarnProgress: { currentVolume: 35, nextKeyAt: 50 },
      accessKeyWeeklyCap: { earned: 0, max: 1 },
    })
  }),
  http.get('*/api/v1/rewards', () => {
    return HttpResponse.json({
      points: 12450,
      tier: 'silver',
      tierProgress: 0.62,
      nextTierPoints: 20000,
      referralCode: 'VEZTA-X7K9',
      referralCount: 14,
      referralEarnings: 1840,
      dailyStreak: 7,
      currentStreak: 7,
      longestStreak: 14,
      streakMilestones: [3, 7, 14, 30],
      feeTier: {
        name: 'Silver',
        discount: 10,
        feeRate: 0.00855,
        nextTier: 'Gold',
        volumeNeeded: 100000,
      },
      missions: [
        {
          id: 'mis-001',
          title: 'Daily Login',
          description: 'Log in to Vezta Terminal',
          reward: 50,
          progress: 1,
          target: 1,
          completed: true,
          type: 'daily',
          icon: 'log-in',
        },
      ],
      accessKeyCount: 3,
      userType: 'general',
      referralRates: { layer1: 0.2, layer2: 0.03, layer3: 0.02 },
      referralVolumeTier: { tier: 1, volume: 4200, nextTierAt: 10000 },
      accessKeyEarnProgress: { currentVolume: 35, nextKeyAt: 50 },
      accessKeyWeeklyCap: { earned: 0, max: 1 },
    })
  }),

  // Get points history
  http.get(`${BASE_URL}/rewards/points-history`, ({ request }) => {
    const url = new URL(request.url)
    const range = url.searchParams.get('range') || '30d'
    return HttpResponse.json({
      points: [
        { date: '2026-04-01', points: 11000 },
        { date: '2026-04-08', points: 11600 },
        { date: '2026-04-15', points: 12150 },
        { date: '2026-04-22', points: 12450 },
      ],
      totalPoints: 12450,
      range,
    })
  }),
  http.get('*/api/v1/rewards/points-history', ({ request }) => {
    const url = new URL(request.url)
    const range = url.searchParams.get('range') || '30d'
    return HttpResponse.json({
      points: [
        { date: '2026-04-01', points: 11000 },
        { date: '2026-04-08', points: 11600 },
        { date: '2026-04-15', points: 12150 },
        { date: '2026-04-22', points: 12450 },
      ],
      totalPoints: 12450,
      range,
    })
  }),

  // Get referrals
  http.get(`${BASE_URL}/rewards/referrals`, () => {
    return HttpResponse.json({
      referrals: [
        {
          address: '0xabc1...def1',
          displayName: 'trader_mike',
          joinedAt: '2026-02-28T10:00:00Z',
          tradingVolume: '4200',
          feesEarned: '42',
          layer: 1,
          status: 'active',
        },
      ],
      customCode: null,
      referralRates: { layer1: 0.2, layer2: 0.03, layer3: 0.02 },
    })
  }),

  // Get referral tree
  http.get(`${BASE_URL}/rewards/referral-tree`, () => {
    return HttpResponse.json({
      layer1: [
        {
          address: '0xabc1',
          displayName: 'trader_mike',
          volume: '4200',
          feesEarned: '42',
          status: 'active',
          layer2: [],
        },
      ],
    })
  }),

  // Complete mission
  http.post(`${BASE_URL}/rewards/missions/:id/complete`, () => {
    return HttpResponse.json({ pointsEarned: 50 })
  }),

  // Claim all missions
  http.post(`${BASE_URL}/rewards/missions/claim-all`, () => {
    return HttpResponse.json({ claimed: 0, totalPointsEarned: 0 })
  }),
  http.post('*/api/v1/rewards/missions/claim-all', () => {
    return HttpResponse.json({ claimed: 0, totalPointsEarned: 0 })
  }),

  // Check code availability
  http.get(`${BASE_URL}/rewards/referral-code/check`, ({ request }) => {
    const url = new URL(request.url)
    const code = url.searchParams.get('code')
    return HttpResponse.json({ available: code !== 'TAKEN' })
  }),

  // Set custom referral code
  http.post(`${BASE_URL}/rewards/referral-code`, async ({ request }) => {
    const body = (await request.json()) as { code: string }
    return HttpResponse.json({ code: body.code })
  }),

  // Get my keys
  http.get(`${BASE_URL}/rewards/keys`, () => {
    return HttpResponse.json({
      keys: [],
      totalActive: 3,
      weeklyCap: { earned: 0, max: 1 },
      eligibility: { eligible: false, reason: 'Need more volume' },
    })
  }),

  // Generate access key
  http.post(`${BASE_URL}/rewards/keys/generate`, () => {
    return HttpResponse.json({ key: 'NEWKEY1', status: 'ACTIVE' })
  }),
]
