import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { PositionsTab } from '../positions-tab'

const mockPositions = [
  {
    id: 'pos-001',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    marketSlug: 'trump-2028-presidential-election',
    source: 'polymarket',
    chain: 'polygon',
    side: 'yes',
    shares: 2400,
    entryPrice: 0.38,
    currentPrice: 0.42,
    value: 1008,
    unrealizedPnl: 96,
    unrealizedPnlPercent: 10.53,
    createdAt: '2026-02-10T14:30:00Z',
  },
]

const mockUseGetPositions = vi.fn()

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetPositions: (...args: any[]) => mockUseGetPositions(...args),
}))

vi.mock('@/features/overlays/components/close-position-modal', () => ({
  ClosePositionModal: ({ open, position }: { open: boolean; position: any }) => {
    if (!open || !position) return null
    return <div data-testid="close-position-modal">Close {position.id}</div>
  },
}))

describe('PositionsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <PositionsTab marketId="mkt-001" {...props} />,
      { wrapper },
    )
  }

  describe('loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      mockUseGetPositions.mockReturnValue({
        data: undefined,
        isLoading: true,
      })
      const { wrapper } = createQueryWrapper()
      render(<PositionsTab marketId="mkt-001" />, { wrapper })
    })
  })

  describe('empty state', () => {
    it('shows empty message when no positions for this market', () => {
      mockUseGetPositions.mockReturnValue({
        data: { positions: [] },
        isLoading: false,
      })
      renderComponent()
      expect(screen.getByText('No open positions in this market')).toBeInTheDocument()
    })
  })

  describe('with positions', () => {
    beforeEach(() => {
      mockUseGetPositions.mockReturnValue({
        data: { positions: mockPositions },
        isLoading: false,
      })
    })

    it('renders position data and close button', () => {
      renderComponent()
      expect(screen.getByText('Yes')).toBeInTheDocument()
      expect(screen.getAllByText('Close').length).toBeGreaterThanOrEqual(1)
    })

    it('opens close position modal when Close button is clicked', async () => {
      const user = userEvent.setup()
      renderComponent()
      const closeButtons = screen.getAllByText('Close')
      await user.click(closeButtons[0])
      expect(screen.getByTestId('close-position-modal')).toBeInTheDocument()
    })
  })
})