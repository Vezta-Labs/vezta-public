import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { NewsTab } from '../news-tab'
import { useGetMarketNews } from '@/lib/api/gen/hooks/marketsController/useGetMarketNews'

vi.mock('@/lib/api/gen/hooks/marketsController/useGetMarketNews', () => ({
  useGetMarketNews: vi.fn(),
}))

describe('NewsTab', () => {
  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <NewsTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      vi.mocked(useGetMarketNews).mockReturnValue({
        data: undefined,
        isLoading: true,
      } as any)
      renderComponent()
      expect(document.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no news', () => {
      vi.mocked(useGetMarketNews).mockReturnValue({
        data: { news: [] },
        isLoading: false,
      } as any)
      renderComponent()
      expect(screen.getByText('No news articles yet')).toBeInTheDocument()
    })
  })
})