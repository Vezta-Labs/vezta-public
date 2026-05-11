import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { mockRewardsData, mockReferralUsers } from '@/lib/mock/rewards'
import type { RewardsData, ReferralUser, ReferralTree } from '@/lib/types/rewards'

// Mock hooks used by CustomCodeModal
vi.mock('@/lib/api/gen/hooks/rewardsController/useCheckCodeAvailability', () => ({
  useCheckCodeAvailability: vi.fn().mockReturnValue({ data: undefined, isFetching: false }),
}))
vi.mock('@/lib/api/gen/hooks/rewardsController/useSetCustomReferralCode', () => ({
  useSetCustomReferralCode: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import { RewardsInvite } from '../rewards-invite'
import { toast } from '@/lib/toast'

// Set up a stable clipboard object in jsdom (which lacks navigator.clipboard)
const clipboardObj = { writeText: vi.fn().mockResolvedValue(undefined) }
Object.defineProperty(navigator, 'clipboard', {
  value: clipboardObj,
  writable: true,
  configurable: true,
})

beforeEach(() => {
  vi.clearAllMocks()
  // Restore clipboard mock after clearAllMocks resets it
  clipboardObj.writeText = vi.fn().mockResolvedValue(undefined)
})

function renderInvite(overrides?: {
  data?: RewardsData
  referralUsers?: ReferralUser[]
  customCode?: string | null
  referralTree?: ReferralTree
  onCustomCodeUpdated?: () => void
}) {
  const { wrapper } = createQueryWrapper()
  return render(
    <RewardsInvite
      data={overrides?.data ?? mockRewardsData}
      referralUsers={overrides?.referralUsers ?? mockReferralUsers}
      referralRates={mockRewardsData.referralRates}
      customCode={overrides?.customCode ?? null}
      referralTree={overrides?.referralTree}
      onCustomCodeUpdated={overrides?.onCustomCodeUpdated}
    />,
    { wrapper }
  )
}

describe('RewardsInvite', () => {
  describe('referral code and link', () => {
    it('renders the referral code', () => {
      renderInvite()

      expect(screen.getByText('VEZTA-X7K9')).toBeInTheDocument()
      expect(screen.getByText('Your Referral Code')).toBeInTheDocument()
    })

    it('copies referral code to clipboard when Copy button is clicked', () => {
      renderInvite()

      const copyButton = screen.getByRole('button', { name: /^copy$/i })
      fireEvent.click(copyButton)

      expect(clipboardObj.writeText).toHaveBeenCalledWith('VEZTA-X7K9')
      expect(toast.success).toHaveBeenCalledWith('Code copied')
    })

    it('copies referral link to clipboard when Share button is clicked', () => {
      renderInvite()

      const shareButton = screen.getByRole('button', { name: /^share$/i })
      fireEvent.click(shareButton)

      expect(clipboardObj.writeText).toHaveBeenCalledWith('https://vezta.io/r/VEZTA-X7K9')
      expect(toast.success).toHaveBeenCalledWith('Referral link copied')
    })
  })

  describe('custom code section', () => {
    it('shows "Not set" when no custom code exists', () => {
      renderInvite({ customCode: null })

      expect(screen.getByText('Not set')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /set code/i })).toBeInTheDocument()
    })

    it('shows custom code when it exists', () => {
      renderInvite({ customCode: 'MYCUSTOM' })

      expect(screen.getByText('MYCUSTOM')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /change/i })).toBeInTheDocument()
    })

    it('opens custom code modal when Set Code button is clicked', async () => {
      const user = userEvent.setup()
      renderInvite({ customCode: null })

      await user.click(screen.getByRole('button', { name: /set code/i }))

      await waitFor(() => {
        expect(screen.getByText('Set Custom Referral Code')).toBeInTheDocument()
      })
    })
  })

  describe('commission rates', () => {
    it('renders commission rate breakdown', () => {
      renderInvite()

      expect(screen.getByText('Commission Rates')).toBeInTheDocument()
      expect(screen.getByText('L1 (Direct)')).toBeInTheDocument()
      expect(screen.getByText('L2 (Indirect)')).toBeInTheDocument()
      expect(screen.getByText('L3 (3rd Degree)')).toBeInTheDocument()
    })

    it('displays correct rate percentages', () => {
      renderInvite()

      // 20%, 3%, 2%
      expect(screen.getByText('20%')).toBeInTheDocument()
      expect(screen.getByText('3%')).toBeInTheDocument()
      expect(screen.getByText('2%')).toBeInTheDocument()
    })
  })

  describe('referral earnings stats', () => {
    it('renders total earned, total referred, and active count', () => {
      renderInvite()

      expect(screen.getByText('Total Earned')).toBeInTheDocument()
      expect(screen.getByText('Total Referred')).toBeInTheDocument()
      expect(screen.getByText('Active')).toBeInTheDocument()
      expect(screen.getByText('14')).toBeInTheDocument() // referralCount
    })

    it('counts active referral users', () => {
      renderInvite()

      // 4 out of 5 mock users are active
      expect(screen.getByText('4')).toBeInTheDocument()
    })
  })

  describe('referral list', () => {
    it('renders referral list table headers', () => {
      renderInvite()

      expect(screen.getByText('Address')).toBeInTheDocument()
      expect(screen.getByText('Layer')).toBeInTheDocument()
      expect(screen.getByText('Joined')).toBeInTheDocument()
      expect(screen.getByText('Volume')).toBeInTheDocument()
      expect(screen.getByText('Fees Generated')).toBeInTheDocument()
    })

    it('renders referral user display names', () => {
      renderInvite()

      expect(screen.getByText('trader_mike')).toBeInTheDocument()
      expect(screen.getByText('crypto_sam')).toBeInTheDocument()
      expect(screen.getByText('degen_alice')).toBeInTheDocument()
      expect(screen.getByText('whale_bob')).toBeInTheDocument()
      expect(screen.getByText('alpha_jane')).toBeInTheDocument()
    })

    it('renders layer badges for referral users', () => {
      renderInvite()

      const l1Badges = screen.getAllByText('L1')
      expect(l1Badges.length).toBe(3) // 3 layer-1 users
      expect(screen.getByText('L2')).toBeInTheDocument()
      expect(screen.getByText('L3')).toBeInTheDocument()
    })

    it('renders status badges for referral users', () => {
      renderInvite()

      const activeBadges = screen.getAllByText('active')
      expect(activeBadges.length).toBe(4)
      expect(screen.getByText('inactive')).toBeInTheDocument()
    })

    it('shows empty state when no referrals exist', () => {
      renderInvite({ referralUsers: [] })

      expect(screen.getByText('No referrals yet.')).toBeInTheDocument()
    })
  })

  describe('referral tree tab', () => {
    it('shows "Referral Tree" tab', () => {
      renderInvite()

      expect(screen.getByText('Referral Tree')).toBeInTheDocument()
    })

    it('shows placeholder message when no tree data is available', async () => {
      const user = userEvent.setup()
      renderInvite({ referralTree: undefined })

      const treeTab = screen.getByText('Referral Tree')
      await user.click(treeTab)

      await waitFor(() => {
        expect(
          screen.getByText('Referral tree will be available once the API is connected.')
        ).toBeInTheDocument()
      })
    })

    it('renders referral tree when data is available', async () => {
      const user = userEvent.setup()
      const tree: ReferralTree = {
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
      }

      renderInvite({ referralTree: tree })

      const treeTab = screen.getByText('Referral Tree')
      await user.click(treeTab)

      await waitFor(() => {
        // ReferralTree should render the node
        expect(screen.getAllByText('trader_mike').length).toBeGreaterThanOrEqual(1)
      })
    })
  })
})
