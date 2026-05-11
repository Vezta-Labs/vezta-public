import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { mockRewardsData } from '@/lib/mock/rewards'
import type { RewardsData } from '@/lib/types/rewards'

// Mock hooks used by AccessKeyPanel (child component)
vi.mock('@/lib/api/gen/hooks/rewardsController/useGetMyKeys', () => ({
  useGetMyKeys: vi.fn().mockReturnValue({ data: undefined }),
  getMyKeysQueryKey: vi.fn().mockReturnValue(['myKeys']),
}))
vi.mock('@/lib/api/gen/hooks/rewardsController/useGenerateAccessKey', () => ({
  useGenerateAccessKey: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/lib/api/gen/hooks/rewardsController/useGetRewards', () => ({
  getRewardsQueryKey: vi.fn().mockReturnValue(['rewards']),
}))

// Mock hooks used by ReferralRateCard (doesn't use hooks, but just in case)
vi.mock('@/lib/api/gen/hooks/rewardsController/useCheckCodeAvailability', () => ({
  useCheckCodeAvailability: vi.fn().mockReturnValue({ data: undefined, isFetching: false }),
}))
vi.mock('@/lib/api/gen/hooks/rewardsController/useSetCustomReferralCode', () => ({
  useSetCustomReferralCode: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
}))

import { RewardsDashboard } from '../rewards-dashboard'

function renderDashboard(data: RewardsData = mockRewardsData) {
  const { wrapper } = createQueryWrapper()
  return render(<RewardsDashboard data={data} />, { wrapper })
}

describe('RewardsDashboard', () => {
  it('renders current points', () => {
    renderDashboard()

    expect(screen.getByText('Current Points')).toBeInTheDocument()
    expect(screen.getByText('12,450')).toBeInTheDocument()
  })

  it('renders tier badge for silver tier', () => {
    renderDashboard()

    // Silver appears in both tier badge and fee tier grid
    const silverElements = screen.getAllByText('Silver')
    expect(silverElements.length).toBeGreaterThanOrEqual(1)
  })

  it('shows points to next tier', () => {
    renderDashboard()

    // 20000 - 12450 = 7550 (component doesn't use toLocaleString)
    const ptsToNext = screen.getAllByText(/7550 pts to next tier/)
    expect(ptsToNext.length).toBeGreaterThanOrEqual(1)
  })

  it('renders fee tier info', () => {
    renderDashboard()

    expect(screen.getByText('Fee Tier')).toBeInTheDocument()
    // Silver mock: discount 0.10 → "10%"
    expect(screen.getByText(/10%/)).toBeInTheDocument()
    expect(screen.getByText(/discount/)).toBeInTheDocument()
  })

  it('renders fee tier levels (Bronze, Silver, Gold, Diamond)', () => {
    renderDashboard()

    expect(screen.getByText('Bronze')).toBeInTheDocument()
    // Silver may appear multiple times (fee tier + tier badge)
    expect(screen.getAllByText('Silver').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Gold')).toBeInTheDocument()
    expect(screen.getByText('Diamond')).toBeInTheDocument()
  })

  it('renders daily streak display', () => {
    renderDashboard()

    expect(screen.getByText('7 Day Streak')).toBeInTheDocument()
  })

  it('renders referral stats', () => {
    renderDashboard()

    expect(screen.getByText('Total Volume')).toBeInTheDocument()
    expect(screen.getByText('Fees Saved')).toBeInTheDocument()
    expect(screen.getByText('Referral Earnings')).toBeInTheDocument()
  })

  it('renders beta access and early access multipliers', () => {
    renderDashboard()

    expect(screen.getByText(/Beta Access/)).toBeInTheDocument()
    expect(screen.getByText(/\+50%/)).toBeInTheDocument()
    expect(screen.getByText(/Early Access/)).toBeInTheDocument()
    expect(screen.getByText(/\+25%/)).toBeInTheDocument()
  })

  it('renders access key panel when data is present', () => {
    renderDashboard()

    expect(screen.getByText('Access Keys')).toBeInTheDocument()
  })

  it('renders referral rate card when data is present', () => {
    renderDashboard()

    expect(screen.getByText('Referral Rates')).toBeInTheDocument()
  })

  it('does not show user type badge for general users', () => {
    renderDashboard()

    // "General" badge should NOT be shown per the component logic
    const generalBadges = screen.queryAllByText('General')
    // The component only shows badge if userType !== 'general'
    expect(generalBadges.length).toBe(0)
  })

  it('shows KOL badge for KOL users', () => {
    renderDashboard({ ...mockRewardsData, userType: 'kol' })

    expect(screen.getByText('KOL')).toBeInTheDocument()
  })

  it('shows Partner badge for partner users', () => {
    renderDashboard({ ...mockRewardsData, userType: 'partner' })

    expect(screen.getByText('Partner')).toBeInTheDocument()
  })

  it('renders with zero points', () => {
    renderDashboard({
      ...mockRewardsData,
      points: 0,
      tier: 'bronze',
      tierProgress: 0,
      nextTierPoints: 5000,
    })

    expect(screen.getByText('0')).toBeInTheDocument()
    // Bronze appears in both tier badge and fee tier grid
    expect(screen.getAllByText('Bronze').length).toBeGreaterThanOrEqual(1)
  })

  it('hides access key panel when earn progress is missing', () => {
    renderDashboard({
      ...mockRewardsData,
      accessKeyEarnProgress: undefined,
    })

    expect(screen.queryByText('Access Keys')).not.toBeInTheDocument()
  })

  it('hides referral rate card when rates are missing', () => {
    renderDashboard({
      ...mockRewardsData,
      referralRates: undefined,
    })

    expect(screen.queryByText('Referral Rates')).not.toBeInTheDocument()
  })
})
