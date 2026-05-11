import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { ActivityTab } from '../activity-tab'
import { getMarketActivity } from '@/lib/api/gen/client/getMarketActivity'

vi.mock('@/lib/api/gen/client/getMarketActivity', () => ({
  getMarketActivity: vi.fn(),
}))
vi.mock('@/features/overlays/components/trader-profile-modal', () => ({
  TraderProfileModal: () => null,
}))

describe('ActivityTab', () => {
  function renderComponent() {
    const { wrapper } = createQueryWrapper()
    return render(<ActivityTab marketId="mkt-001" />, { wrapper })
  }

  describe('loading state', () => {
    it('shows loading spinner when request is pending', () => {
      vi.mocked(getMarketActivity).mockImplementation(() => new Promise(() => {}))
      renderComponent()
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no trades', async () => {
      vi.mocked(getMarketActivity).mockResolvedValue({
        trades: [],
        total: 0,
        stats: undefined,
      } as any)
      renderComponent()

      await waitFor(() => {
        expect(screen.getByText('No trade activity')).toBeInTheDocument()
      })
    })
  })
})