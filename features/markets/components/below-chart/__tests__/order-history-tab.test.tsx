import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { OrderHistoryTab } from '../order-history-tab'
import { useGetOrderHistory } from '@/lib/api/gen/hooks/portfolioController'
import { useCancelOrder } from '@/lib/api/gen/hooks/tradingController'

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetOrderHistory: vi.fn(),
}))

vi.mock('@/lib/api/gen/hooks/tradingController', () => ({
  useCancelOrder: vi.fn(),
}))

describe('OrderHistoryTab', () => {
  vi.mocked(useCancelOrder).mockReturnValue({
    mutateAsync: vi.fn(),
  } as any)

  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <OrderHistoryTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      vi.mocked(useGetOrderHistory).mockReturnValue({
        data: undefined,
        isLoading: true,
      } as any)
      renderComponent()
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no order history', () => {
      vi.mocked(useGetOrderHistory).mockReturnValue({
        data: { orders: [] },
        isLoading: false,
      } as any)
      renderComponent()
      expect(screen.getByText('No order history')).toBeInTheDocument()
    })
  })
})