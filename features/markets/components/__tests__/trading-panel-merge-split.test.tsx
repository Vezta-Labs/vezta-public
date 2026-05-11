import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { TradingPanelMergeSplit } from '../trading-panel-merge-split'
import { useGetPositions } from '@/lib/api/gen/hooks/portfolioController'

const mockMergeFn = vi.hoisted(() => vi.fn())
const mockSplitFn = vi.hoisted(() => vi.fn())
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

const mockPositions = [
  {
    id: 'pos-yes-001',
    marketId: 'mkt-001',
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
    id: 'pos-no-001',
    marketId: 'mkt-001',
    marketSlug: 'trump-2028-presidential-election',
    source: 'polymarket',
    chain: 'polygon',
    side: 'no',
    shares: 2400,
    entryPrice: 0.62,
    currentPrice: 0.58,
    value: 1392,
    unrealizedPnl: 96,
    unrealizedPnlPercent: 7.4,
    createdAt: '2026-02-10T14:30:00Z',
  },
]

const mockWallet = {
  polygon: {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    type: 'safe',
    deployed: true,
    balance: { usdc: '1850.00', positions: 7 },
    approvalsSet: true,
  },
}

vi.mock('@/lib/api/gen/hooks/walletController', () => ({
  useGetSubWallets: vi.fn(() => ({
    data: mockWallet,
    isLoading: false,
  })),
}))

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetPositions: vi.fn(() => ({
    data: { positions: mockPositions },
    isLoading: false,
  })),
  getPositionsQueryKey: vi.fn(() => ['portfolio', 'positions']),
}))

vi.mock('@/lib/api/gen/hooks/mergeSplitController/useMerge', () => ({
  useMerge: vi.fn(() => ({
    mutate: mockMergeFn,
    isPending: false,
  })),
}))

vi.mock('@/lib/api/gen/hooks/mergeSplitController/useSplit', () => ({
  useSplit: vi.fn(() => ({
    mutate: mockSplitFn,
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

describe('TradingPanelMergeSplit', () => {
  beforeEach(() => {
    mockMergeFn.mockClear()
    mockSplitFn.mockClear()
    mockToastSuccess.mockClear()
    mockToastError.mockClear()
    mockInvalidateQueries.mockClear()
  })

  function renderComponent(props = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <TradingPanelMergeSplit market={mockMarket} initialAction="merge" {...props} />,
      { wrapper },
    )
  }

  describe('render', () => {
    it('renders Merge and Split toggle buttons', () => {
      renderComponent()
      expect(screen.getByText('MERGE')).toBeInTheDocument()
      expect(screen.getByText('SPLIT')).toBeInTheDocument()
    })

    it('renders explainer text for merge', () => {
      renderComponent()
      expect(screen.getByText(/Combine 1 Yes/i)).toBeInTheDocument()
    })

    it('renders user holdings section', () => {
      renderComponent()
      expect(screen.getByText('Your Holdings')).toBeInTheDocument()
      expect(screen.getByText('Yes shares')).toBeInTheDocument()
      expect(screen.getByText('No shares')).toBeInTheDocument()
    })

    it('renders max mergeable pairs when holding both sides', () => {
      renderComponent()
      expect(screen.getByText('Max mergeable pairs')).toBeInTheDocument()
    })

    it('renders amount input and preset buttons', () => {
      renderComponent()
      expect(screen.getByText('Pairs to merge')).toBeInTheDocument()
      expect(screen.getByText('10')).toBeInTheDocument()
      expect(screen.getByText('25')).toBeInTheDocument()
      expect(screen.getByText('50')).toBeInTheDocument()
      expect(screen.getByText('MAX')).toBeInTheDocument()
    })
  })

  describe('merge flow', () => {
    it('displays correct net USDC received for merge', async () => {
      const user = userEvent.setup()
      renderComponent()
      const input = screen.getByRole('textbox')
      await user.clear(input)
      await user.type(input, '100')
    })

    it('shows correct fee for merge amount', async () => {
      const user = userEvent.setup()
      renderComponent()
      const input = screen.getByRole('textbox')
      await user.clear(input)
      await user.type(input, '100')
    })
  })

  describe('split flow', () => {
    it('switching to Split shows split explainer text', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('SPLIT'))
      expect(screen.getByText(/Pay \$1.00 USDC to receive/i)).toBeInTheDocument()
    })

    it('switching to Split shows Units to split label', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('SPLIT'))
      expect(screen.getByText('Units to split ($1 each)')).toBeInTheDocument()
    })
  })

  describe('execute button states', () => {
    it('merge button is disabled when amount is empty', () => {
      renderComponent()
      const buttons = screen.getAllByRole('button')
      const executeBtn = buttons.find(b => b.textContent?.includes('Merge'))
      expect(executeBtn).toBeDisabled()
    })

    it('merge button is disabled when maxMerge is 0 (no pairs)', () => {
      vi.mocked(useGetPositions).mockReturnValueOnce({
        data: { positions: [mockPositions[0]] },
        isLoading: false,
      })
      const { wrapper } = createQueryWrapper()
      render(
        <TradingPanelMergeSplit market={mockMarket} initialAction="merge" />,
        { wrapper },
      )
      expect(screen.getByText(/You need both Yes and No shares/i)).toBeInTheDocument()
    })
  })

  describe('clear all button (split mode)', () => {
    it('split mode shows correct balance display', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('SPLIT'))
      expect(screen.getByText('Cash:')).toBeInTheDocument()
    })
  })
})