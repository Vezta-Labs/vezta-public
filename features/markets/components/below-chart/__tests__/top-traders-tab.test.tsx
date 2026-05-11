import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { TopTradersTab } from '../top-traders-tab'
import { useGetMarketTopTraders } from '@/lib/api/gen/hooks/marketsController'

vi.mock('@/lib/api/gen/hooks/marketsController', () => ({
  useGetMarketTopTraders: vi.fn(),
}))

describe('TopTradersTab', () => {
  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <TopTradersTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      vi.mocked(useGetMarketTopTraders).mockReturnValue({
        data: undefined,
        isLoading: true,
      } as any)
      renderComponent()
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no traders', () => {
      vi.mocked(useGetMarketTopTraders).mockReturnValue({
        data: { traders: [] },
        isLoading: false,
      } as any)
      renderComponent()
      expect(screen.getByText('No top traders data available.')).toBeInTheDocument()
    })
  })
})