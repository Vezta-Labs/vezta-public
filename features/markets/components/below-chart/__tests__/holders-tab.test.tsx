import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { HoldersTab } from '../holders-tab'
import { useGetMarketHolders } from '@/lib/api/gen/hooks/marketsController'

vi.mock('@/lib/api/gen/hooks/marketsController', () => ({
  useGetMarketHolders: vi.fn(),
}))

describe('HoldersTab', () => {
  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <HoldersTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      vi.mocked(useGetMarketHolders).mockReturnValue({
        data: undefined,
        isLoading: true,
      } as any)
      renderComponent()
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no holders', () => {
      vi.mocked(useGetMarketHolders).mockReturnValue({
        data: { holders: [] },
        isLoading: false,
      } as any)
      renderComponent()
      expect(screen.getByText('No holders data available.')).toBeInTheDocument()
    })
  })
})