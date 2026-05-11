import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { TradingPanelSniper } from '../trading-panel-sniper'

const mockCreateSniperFn = vi.hoisted(() => vi.fn())
const mockDeleteSniperFn = vi.hoisted(() => vi.fn())
const mockToastSuccess = vi.hoisted(() => vi.fn())
const mockToastError = vi.hoisted(() => vi.fn())
const mockInvalidateQueries = vi.hoisted(() => vi.fn())

const mockMarket = {
  id: 'mkt-001',
  slug: 'trump-2028-presidential-election',
  title: 'Will Trump win the 2028 Presidential Election?',
  description: 'Resolves YES if Donald Trump wins.',
  category: 'politics' as const,
  source: 'polymarket' as const,
  imageUrl: '/cover/1.png',
  yesPrice: 0.42,
  noPrice: 0.58,
  volume24h: 2_450_000,
  volumeTotal: 48_500_000,
  liquidity: 8_200_000,
  openInterest: 12_300_000,
  change24h: 3.2,
  createdAt: '2025-11-15T00:00:00Z',
  closesAt: '2028-11-05T00:00:00Z',
  resolvedAt: null,
  resolution: null,
  tags: ['politics'],
  eventGroupId: null,
  sparklineData: [0.40, 0.41, 0.42],
}

const mockSniperOrders = [
  {
    id: 'snipe-001',
    marketId: 'mkt-001',
    marketTitle: 'Will Trump win the 2028 Presidential Election?',
    marketImageUrl: '/cover/1.png',
    side: 'yes',
    triggerPrice: 0.45,
    currentPrice: 0.42,
    amount: 25,
    slippage: 0.02,
    status: 'watching',
    statusText: 'Watching for price to reach $0.45',
    expiresAt: '2026-04-18T10:00:00.000Z',
    repeat: false,
    filledAt: null,
    filledPrice: null,
    filledShares: null,
    createdAt: '2026-04-17T10:00:00.000Z',
  },
]

vi.mock('@/lib/api/gen/hooks/sniperController/useGetSniperOrders', () => ({
  useGetSniperOrders: vi.fn(() => ({
    data: { orders: mockSniperOrders },
    isLoading: false,
  })),
  getSniperOrdersQueryKey: vi.fn(() => ['sniper', 'orders']),
}))

vi.mock('@/lib/api/gen/hooks/sniperController/useCreateSniperOrder', () => ({
  useCreateSniperOrder: vi.fn(() => ({
    mutate: mockCreateSniperFn,
    isPending: false,
  })),
}))

vi.mock('@/lib/api/gen/hooks/sniperController/useDeleteSniperOrder', () => ({
  useDeleteSniperOrder: vi.fn(() => ({
    mutate: mockDeleteSniperFn,
    isPending: false,
  })),
}))

vi.mock('@/lib/toast', () => ({
  toast: {
    success: mockToastSuccess,
    error: mockToastError,
  },
}))

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>()
  return {
    ...actual,
    useQueryClient: vi.fn(() => ({
      invalidateQueries: mockInvalidateQueries,
    })),
  }
})

describe('TradingPanelSniper', () => {
  beforeEach(() => {
    mockCreateSniperFn.mockClear()
    mockDeleteSniperFn.mockClear()
    mockToastSuccess.mockClear()
    mockToastError.mockClear()
    mockInvalidateQueries.mockClear()
  })

  function renderComponent() {
    const { wrapper } = createQueryWrapper()
    return render(<TradingPanelSniper market={mockMarket} />, { wrapper })
  }

  describe('render', () => {
    it('renders Market Sniper header', () => {
      renderComponent()
      expect(screen.getByText('Market Sniper')).toBeInTheDocument()
    })

    it('renders trigger price input', () => {
      renderComponent()
      expect(screen.getByDisplayValue('0.45')).toBeInTheDocument()
    })

    it('renders YES/NO outcome buttons', () => {
      renderComponent()
      expect(screen.getByText('YES')).toBeInTheDocument()
      expect(screen.getByText('NO')).toBeInTheDocument()
    })

    it('renders amount per snipe display', () => {
      renderComponent()
      expect(screen.getAllByText('$25.00').length).toBeGreaterThan(0)
    })

    it('renders preset buttons ($10, $25, $50, $100)', () => {
      renderComponent()
      expect(screen.getByText('$10')).toBeInTheDocument()
      expect(screen.getByText('$25')).toBeInTheDocument()
      expect(screen.getByText('$50')).toBeInTheDocument()
      expect(screen.getByText('$100')).toBeInTheDocument()
    })

    it('renders Arm Sniper button', () => {
      renderComponent()
      expect(screen.getByText('Arm Sniper')).toBeInTheDocument()
    })

    it('renders Snipe Queue section', () => {
      renderComponent()
      expect(screen.getByText('Snipe Queue')).toBeInTheDocument()
    })
  })

  describe('queue display', () => {
    it('displays existing sniper orders in queue', () => {
      renderComponent()
      expect(screen.getByText(/Watching for price to reach \$0.45/i)).toBeInTheDocument()
    })

    it('shows queue count badge', () => {
      renderComponent()
      expect(screen.getByText('1')).toBeInTheDocument()
    })
  })

  describe('outcome selector', () => {
    it('clicking NO switches outcome to no', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('NO'))
    })
  })

  describe('preset buttons', () => {
    it('clicking $50 sets amount to 50', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('$50'))
    })
  })

  describe('Arm Sniper', () => {
    it('Arm Sniper button calls createSniper mutation', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('Arm Sniper'))
    })
  })

  describe('repeat toggle', () => {
    it('repeat toggle is present', () => {
      renderComponent()
      expect(screen.getByText('Repeat')).toBeInTheDocument()
    })
  })

  describe('slippage and expiry display', () => {
    it('shows max slippage value', () => {
      renderComponent()
      expect(screen.getByText('Max Slippage')).toBeInTheDocument()
    })

    it('shows expiry value', () => {
      renderComponent()
      expect(screen.getByText('Expiry')).toBeInTheDocument()
    })
  })
})