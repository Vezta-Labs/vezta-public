import type { RewardsData, Mission, ReferralUser } from '@/lib/types/rewards'
import type { Challenge } from '@/lib/types/event'

export const mockRewardsData: RewardsData = {
  points: 12_450,
  tier: 'silver',
  tierProgress: 0.62,
  nextTierPoints: 20_000,
  referralCode: 'VEZTA-X7K9',
  referralCount: 14,
  referralEarnings: 1_840,
  dailyStreak: 7,
  currentStreak: 7,
  longestStreak: 14,
  streakMilestones: [3, 7, 14, 30],
  missions: [
    // Onboarding missions (Getting Started)
    { id: 'mis-016', title: 'Email Verified', description: 'Verify your email address', reward: 25, progress: 1, target: 1, completed: true, type: 'one_time', icon: 'shield-check', category: 'onboarding' },
    { id: 'mis-017', title: 'First Prediction', description: 'Place your first trade', reward: 50, progress: 1, target: 1, completed: true, type: 'one_time', icon: 'rocket', category: 'onboarding' },
    { id: 'mis-018', title: 'Market Explorer', description: 'View your first market detail page', reward: 15, progress: 1, target: 1, completed: true, type: 'one_time', icon: 'compass', category: 'onboarding' },
    { id: 'mis-019', title: 'Watchlist Starter', description: 'Add a market to your watchlist', reward: 25, progress: 0, target: 1, completed: false, type: 'one_time', icon: 'star', category: 'onboarding' },
    { id: 'mis-020', title: 'Alert Hunter', description: 'Set your first price alert', reward: 25, progress: 0, target: 1, completed: false, type: 'one_time', icon: 'bell-ring', category: 'onboarding' },
    // Daily missions
    { id: 'mis-001', title: 'Daily Check-In', description: 'Check in daily', reward: 10, progress: 1, target: 1, completed: true, type: 'daily', icon: 'calendar', category: 'trading' },
    { id: 'mis-002', title: 'Trade Daily', description: 'Place at least 1 trade today', reward: 100, progress: 1, target: 1, completed: true, type: 'daily', icon: 'arrow-right-left', category: 'trading' },
    { id: 'mis-003', title: 'Win a Trade', description: 'Close a trade in profit', reward: 200, progress: 1, target: 1, completed: true, type: 'daily', icon: 'trophy', category: 'trading' },
    { id: 'mis-004', title: 'Trade $500+', description: 'Trade at least $500 in volume today', reward: 150, progress: 320, target: 500, completed: false, type: 'daily', icon: 'dollar-sign', category: 'trading' },
    { id: 'mis-005', title: 'Explore 5 Markets', description: 'View 5 different market detail pages', reward: 75, progress: 3, target: 5, completed: false, type: 'daily', icon: 'search', category: 'trading' },
    { id: 'mis-025', title: 'Quick Trade', description: 'Place a trade of $10+', reward: 15, progress: 0, target: 10, completed: false, type: 'daily', icon: 'zap', category: 'trading' },
    { id: 'mis-027', title: 'Limit Player', description: 'Place a limit order', reward: 30, progress: 0, target: 1, completed: false, type: 'daily', icon: 'sliders-horizontal', category: 'trading' },
    // Weekly missions
    { id: 'mis-006', title: '7-Day Streak', description: 'Check in 7 days in a row', reward: 100, progress: 7, target: 7, completed: true, type: 'weekly', icon: 'flame', category: 'trading' },
    { id: 'mis-007', title: 'Predict 3 Events', description: 'Place trades on 3 different events this week', reward: 50, progress: 2, target: 3, completed: false, type: 'weekly', icon: 'target', category: 'trading' },
    { id: 'mis-008', title: 'Weekly Volume King', description: 'Trade $5,000+ this week', reward: 500, progress: 3200, target: 5000, completed: false, type: 'weekly', icon: 'crown', category: 'trading' },
    { id: 'mis-009', title: 'Social Butterfly', description: 'Post 3 comments on different markets', reward: 150, progress: 1, target: 3, completed: false, type: 'weekly', icon: 'message-circle', category: 'social' },
    { id: 'mis-010', title: 'Social Post', description: 'Tweet with #Vezta tag', reward: 75, progress: 0, target: 1, completed: false, type: 'weekly', icon: 'twitter', category: 'social' },
    { id: 'mis-031', title: 'Diversifier', description: 'Trade in 3 different categories', reward: 75, progress: 1, target: 3, completed: false, type: 'weekly', icon: 'layers', category: 'trading' },
    { id: 'mis-033', title: 'Oracle', description: 'Win 3 predictions in a row', reward: 200, progress: 1, target: 3, completed: false, type: 'weekly', icon: 'eye', category: 'trading' },
    // Monthly missions
    { id: 'mis-051', title: 'Monthly Grinder', description: 'Trade $10,000+ this month', reward: 1000, progress: 4200, target: 10000, completed: false, type: 'monthly', icon: 'flame', category: 'trading' },
    { id: 'mis-052', title: 'Consistency King', description: 'Trade on 20+ different days this month', reward: 750, progress: 12, target: 20, completed: false, type: 'monthly', icon: 'calendar-days', category: 'trading' },
    // One-time achievements
    { id: 'mis-011', title: '30-Day Streak', description: 'Check in 30 days in a row', reward: 500, progress: 14, target: 30, completed: false, type: 'one_time', icon: 'trophy', category: 'milestone' },
    { id: 'mis-036', title: 'Beginner Trader', description: 'Reach $100 lifetime volume', reward: 50, progress: 100, target: 100, completed: true, type: 'one_time', icon: 'badge', category: 'milestone' },
    { id: 'mis-037', title: 'Active Trader', description: 'Reach $1,000 lifetime volume', reward: 150, progress: 780, target: 1000, completed: false, type: 'one_time', icon: 'badge-check', category: 'milestone' },
    { id: 'mis-044', title: 'First Referral', description: 'Invite your first friend who joins', reward: 200, progress: 0, target: 1, completed: false, type: 'one_time', icon: 'user-plus', category: 'social' },
    { id: 'mis-054', title: 'Politics Expert', description: 'Win 5 predictions in Politics', reward: 200, progress: 2, target: 5, completed: false, type: 'one_time', icon: 'landmark', category: 'milestone' },
  ],
  feeTier: {
    name: 'Silver',
    discount: 0.10,
    feeRate: 0.00855,
    nextTier: 'Gold',
    volumeNeeded: 100_000,
  },
  accessKeyCount: 3,
  userType: 'general',
  referralRates: { layer1: 0.20, layer2: 0.03, layer3: 0.02 },
  referralVolumeTier: { tier: 1, volume: 4_200, nextTierAt: 10_000 },
  accessKeyEarnProgress: { currentVolume: 35, nextKeyAt: 50 },
  accessKeyWeeklyCap: { earned: 0, max: 1 },
}

export const mockReferralUsers: ReferralUser[] = [
  { address: '0xabc1...def1', displayName: 'trader_mike', joinedAt: '2026-02-28T10:00:00Z', volume: 4_200, feesGenerated: 42, layer: 1, status: 'active' },
  { address: '0xabc2...def2', displayName: 'crypto_sam', joinedAt: '2026-02-25T08:30:00Z', volume: 12_800, feesGenerated: 128, layer: 1, status: 'active' },
  { address: '0xabc3...def3', displayName: 'degen_alice', joinedAt: '2026-02-20T14:15:00Z', volume: 28_500, feesGenerated: 285, layer: 2, status: 'active' },
  { address: '0xabc4...def4', displayName: 'whale_bob', joinedAt: '2026-02-15T09:45:00Z', volume: 45_000, feesGenerated: 450, layer: 1, status: 'inactive' },
  { address: '0xabc5...def5', displayName: 'alpha_jane', joinedAt: '2026-02-10T16:20:00Z', volume: 8_900, feesGenerated: 89, layer: 3, status: 'active' },
]

export const mockChallenges: Challenge[] = [
  { id: 'chl-001', title: 'March Madness Predictor', description: 'Correctly predict 10 sports markets in March', reward: 5000, rewardType: 'points', progress: 4, target: 10, endsAt: '2026-03-31T23:59:59Z', participants: 2_340, difficulty: 'medium' },
  { id: 'chl-002', title: 'Crypto Bull Run Challenge', description: 'Achieve 50%+ ROI on crypto markets this month', reward: 100, rewardType: 'usd', progress: 32, target: 50, endsAt: '2026-03-31T23:59:59Z', participants: 1_890, difficulty: 'hard' },
  { id: 'chl-003', title: 'Volume Warrior', description: 'Trade $10,000+ total volume this week', reward: 2000, rewardType: 'points', progress: 6_800, target: 10000, endsAt: '2026-03-14T23:59:59Z', participants: 3_120, difficulty: 'easy' },
  { id: 'chl-004', title: 'Diversification Master', description: 'Hold positions in 5 different categories simultaneously', reward: 1500, rewardType: 'points', progress: 3, target: 5, endsAt: '2026-03-31T23:59:59Z', participants: 980, difficulty: 'medium' },
  { id: 'chl-005', title: 'Sharp Shooter', description: 'Maintain 70%+ win rate over 20 trades', reward: 250, rewardType: 'usd', progress: 12, target: 20, endsAt: '2026-04-15T23:59:59Z', participants: 1_450, difficulty: 'hard' },
]
