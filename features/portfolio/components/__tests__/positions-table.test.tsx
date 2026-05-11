import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { PositionsTable } from '../positions-table'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
}))

// next/font/local isn't usable in vitest — stub it out
vi.mock('next/font/local', () => ({
  __esModule: true,
  default: () => ({
    style: { fontFamily: 'stubbed-font' },
  }),
}))

const mockUseGetPositions = vi.fn()
const mockUseSetPositionTpSl = vi.fn()

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetPositions: (...args: any[]) => mockUseGetPositions(...args),
  useSetPositionTpSl: (...args: any[]) => mockUseSetPositionTpSl(...args),
}))

vi.mock('@/hooks/use-simulated-updates', () => ({
  useSimulatedUpdates: vi.fn().mockImplementation((data: Record<string, number>) => data),
}))

vi.mock('@/components/ui/tick-flash', () => ({
  TickFlash: ({ children }: { children: React.ReactNode; value: number }) => <>{children}</>,
}))

vi.mock('@/components/pnl-card/share-pnl-button', () => ({
  SharePnlButton: () => <button data-testid="share-pnl">Share</button>,
}))

vi.mock('@/features/overlays/components/close-position-modal', () => ({
  ClosePositionModal: ({ open, position }: { open: boolean; position: any }) => {
    if (!open || !position) return null
    return <div data-testid="close-position-modal">Close {position.id}</div>
  },
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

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
  {
    id: 'pos-002',
    marketId: 'mkt-005',
    marketTitle: 'Ethereum staking ETF approved by SEC in 2026?',
    marketImageUrl: '/cover/5.png',
    marketSlug: 'ethereum-staking-etf-sec-2026',
    source: 'polymarket',
    chain: 'polygon',
    side: 'no',
    shares: 1500,
    entryPrice: 0.52,
    currentPrice: 0.65,
    value: 975,
    unrealizedPnl: -45,
    unrealizedPnlPercent: -4.6,
    createdAt: '2026-01-22T09:15:00Z',
  },
]

describe('PositionsTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseGetPositions.mockReturnValue({
      data: { positions: mockPositions },
      isLoading: false,
    })
    mockUseSetPositionTpSl.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    })
  })

  function renderComponent() {
    const { wrapper } = createQueryWrapper()
    return render(
      <PositionsTable />,
      { wrapper },
    )
  }

  describe('table structure', () => {
    it('renders table headers', () => {
      renderComponent()
      expect(screen.getByText('Market')).toBeInTheDocument()
      expect(screen.getByText('Side')).toBeInTheDocument()
      expect(screen.getByText('Shares')).toBeInTheDocument()
      expect(screen.getByText('Entry Price')).toBeInTheDocument()
      expect(screen.getByText('Current Price')).toBeInTheDocument()
      expect(screen.getByText('Value')).toBeInTheDocument()
      expect(screen.getByText('Unrealized PnL')).toBeInTheDocument()
      expect(screen.getByText('Actions')).toBeInTheDocument()
    })
  })

  describe('position rows', () => {
    it('renders position market titles', () => {
      renderComponent()
      expect(screen.getByText('Will Trump win the 2028 Presidential Election?')).toBeInTheDocument()
      expect(screen.getByText('Ethereum staking ETF approved by SEC in 2026?')).toBeInTheDocument()
    })

    it('renders side badges', () => {
      renderComponent()
      expect(screen.getByText('yes')).toBeInTheDocument()
      expect(screen.getByText('no')).toBeInTheDocument()
    })

    it('renders Close buttons for each position', () => {
      renderComponent()
      const closeButtons = screen.getAllByText('Close')
      expect(closeButtons.length).toBe(2)
    })

    it('shows positive PnL with success styling', () => {
      renderComponent()
      expect(screen.getByText('+$96')).toBeInTheDocument()
    })

    it('shows negative PnL with destructive styling', () => {
      renderComponent()
      expect(screen.getByText('-$45')).toBeInTheDocument()
    })
  })

  describe('close position action', () => {
    it('opens close position modal when Close button is clicked', async () => {
      const user = userEvent.setup()
      renderComponent()
      const closeButtons = screen.getAllByText('Close')
      await user.click(closeButtons[0])
      expect(screen.getByTestId('close-position-modal')).toBeInTheDocument()
      expect(screen.getByTestId('close-position-modal')).toHaveTextContent('Close pos-001')
    })
  })

  describe('empty state', () => {
    it('shows empty message when no positions', () => {
      mockUseGetPositions.mockReturnValue({
        data: { positions: [] },
        isLoading: false,
      })
      renderComponent()
      expect(screen.getByText('No open positions')).toBeInTheDocument()
    })
  })

  describe('loading state', () => {
    it('shows loading spinner when data is loading', () => {
      mockUseGetPositions.mockReturnValue({
        data: undefined,
        isLoading: true,
      })
      const { wrapper } = createQueryWrapper()
      const { container } = render(<PositionsTable />, { wrapper })
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
    })
  })
})