export type RewardTier = 'bronze' | 'silver' | 'gold' | 'diamond'

export interface ReferralRates {
  layer1: number
  layer2: number
  layer3: number
}

export interface RewardsData {
  points: number
  tier: RewardTier
  tierProgress: number
  nextTierPoints: number
  referralCode: string
  referralCount: number
  referralEarnings: number
  dailyStreak: number
  currentStreak: number
  longestStreak: number
  streakMilestones: number[]
  missions: Mission[]
  feeTier: { name: string; discount: number; feeRate: number; nextTier: string; volumeNeeded: number }
  // New fields from expanded backend
  accessKeyCount?: number
  userType?: 'general' | 'kol' | 'partner'
  referralRates?: ReferralRates
  referralVolumeTier?: { tier: number; volume: number; nextTierAt: number | null }
  accessKeyEarnProgress?: { currentVolume: number; nextKeyAt: number }
  accessKeyWeeklyCap?: { earned: number; max: number }
}

export interface Mission {
  id: string
  title: string
  description: string
  reward: number
  progress: number
  target: number
  completed: boolean
  claimed?: boolean
  type: 'daily' | 'weekly' | 'monthly' | 'challenge' | 'one_time' | 'seasonal'
  icon: string
  category?: 'onboarding' | 'trading' | 'social' | 'milestone' | 'seasonal' | null
  startsAt?: string | null
  endsAt?: string | null
}

export interface ReferralUser {
  address: string
  displayName: string
  joinedAt: string
  volume: number
  feesGenerated: number
  layer?: number
  status?: 'active' | 'inactive'
}

export interface ReferralsData {
  referralCode: string
  customCode: string | null
  totalReferred: number
  totalVolume: number
  totalEarnings: number
  referralRates: ReferralRates
  volumeTier: number
  referrals: ReferralUser[]
}

export interface ReferralTreeNode {
  address: string
  displayName: string | null
  volume: string
  feesEarned: string
  status: 'active' | 'inactive'
}

export interface ReferralTreeL2Node extends ReferralTreeNode {
  layer3: ReferralTreeNode[]
}

export interface ReferralTreeL1Node extends ReferralTreeNode {
  layer2: ReferralTreeL2Node[]
}

export interface ReferralTree {
  layer1: ReferralTreeL1Node[]
}
