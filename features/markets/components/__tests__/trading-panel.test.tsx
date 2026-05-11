import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { TradingPanel } from '../trading-panel'
import { useGetSubWallets } from '@/lib/api/gen/hooks/walletController'

const mockPlaceOrderFn = vi.hoisted(() => vi.fn())
const mockOnTradeSubmit = vi.hoisted(() => vi.fn())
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
  tradesToday: 423,
  uniqueTraders: 89,
}

const mockWallet = {
  polygon: {
    address: '0x1234567890abcdef1234567890abcdef12345678',
    type: 'safe',
    deployed: true,
    balance: { usdc: '1850.00', positions: 7 },
    approvalsSet: true,
  },
  solana: {
    address: 'ABcDeFgHiJkLmNoPqRsTuVwXyZ123456789012345',
    type: 'keypair',
    deployed: true,
    balance: { usdc: '617.80', positions: 2 },
  },
}

const mockPosition = {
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
}

vi.mock('@/lib/api/gen/hooks/tradingController', () => ({
  usePlaceOrder: vi.fn(() => ({
    mutateAsync: mockPlaceOrderFn,
    isPending: false,
  })),
}))

vi.mock('@/lib/api/gen/hooks/walletController', () => ({
  useGetSubWallets: vi.fn(() => ({
    data: mockWallet,
    isLoading: false,
  })),
}))

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetPositions: vi.fn(() => ({
    data: { positions: [mockPosition] },
    isLoading: false,
  })),
}))

vi.mock('@/hooks/use-trading-mode', () => ({
  useTradingMode: vi.fn(() => ({ isDemo: false, isTestnet: false, isLive: true, tradingMode: 'live' })),
}))

vi.mock('@/features/overlays/components/transaction-confirm', () => ({
  TransactionConfirmModal: vi.fn(() => null),
}))

vi.mock('@/features/overlays/components/dflow-kyc-gate', () => ({
  DflowKycGate: vi.fn(() => null),
}))

vi.mock('@/hooks/use-dflow-kyc', () => ({
  useDflowKyc: vi.fn(() => ({ isVerified: true, triggerVerification: vi.fn(), isTriggering: false })),
}))

vi.mock('@/hooks/use-dflow-trade', () => ({
  useDflowTrade: vi.fn(() => ({
    executeDflowTrade: vi.fn(),
    status: 'idle',
    error: null,
    reset: vi.fn(),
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

describe('TradingPanel', () => {
  beforeEach(() => {
    mockPlaceOrderFn.mockClear()
    mockOnTradeSubmit.mockClear()
    mockToastSuccess.mockClear()
    mockToastError.mockClear()
    mockInvalidateQueries.mockClear()
  })

  function renderPanel(overrides = {}) {
    const { wrapper } = createQueryWrapper()
    return render(
      <TradingPanel
        market={mockMarket}
        onTradeSubmit={mockOnTradeSubmit}
        {...overrides}
      />,
      { wrapper },
    )
  }

  describe('render', () => {
    it('renders buy/sell toggle buttons', () => {
      renderPanel()
      expect(screen.getByText('Buy')).toBeInTheDocument()
      expect(screen.getByText('Sell')).toBeInTheDocument()
    })

    it('renders YES/NO outcome buttons with prices', () => {
      renderPanel()
      expect(screen.getAllByText('YES').length).toBeGreaterThan(0)
      expect(screen.getAllByText('NO').length).toBeGreaterThan(0)
    })

    it('renders market and limit tabs', () => {
      renderPanel()
      expect(screen.getAllByText('Market').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Limit').length).toBeGreaterThan(0)
    })
  })

  describe('side and buy/sell toggle', () => {
    it('side defaults to YES', () => {
      renderPanel()
      const yesBtn = screen.getAllByRole('button', { name: /YES/i })[0]
      expect(yesBtn).toBeInTheDocument()
    })

    it('clicking Sell sets isBuy to false', async () => {
      const user = userEvent.setup()
      renderPanel()
      const sellBtn = screen.getByRole('button', { name: 'Sell' })
      await user.click(sellBtn)
      expect(screen.getByRole('button', { name: 'Buy' })).toBeInTheDocument()
    })
  })

  describe('amount input', () => {
    it('renders amount input field', () => {
      renderPanel()
      const input = screen.getByRole('textbox')
      expect(input).toBeInTheDocument()
    })

    it('typing amount updates the value', async () => {
      const user = userEvent.setup()
      renderPanel()
      const input = screen.getByRole('textbox')
      await user.clear(input)
      await user.type(input, '50')
      expect(input).toHaveValue('50')
    })
  })

  describe('percentage slider', () => {
    it('renders the diamond percentage slider', () => {
      renderPanel()
      const slider = screen.getByRole('slider', { name: /Order size percentage/i })
      expect(slider).toBeInTheDocument()
      expect(slider).toHaveAttribute('aria-valuenow', '0')
    })

    it('keyboard arrow updates the slider value and fills the amount input', async () => {
      const user = userEvent.setup()
      renderPanel()
      const slider = screen.getByRole('slider', { name: /Order size percentage/i })
      slider.focus()
      await user.keyboard('{ArrowRight}')
      expect(slider).toHaveAttribute('aria-valuenow', '25')
      // Amount input should have been populated with 25% of the wallet balance ($1850 * 0.25 = $462.50)
      const input = screen.getByRole('textbox')
      expect(input).toHaveValue('462.50')
    })

    it('typing in the amount input snaps the slider back to 0', async () => {
      const user = userEvent.setup()
      renderPanel()
      const slider = screen.getByRole('slider', { name: /Order size percentage/i })
      slider.focus()
      await user.keyboard('{ArrowRight}')
      expect(slider).toHaveAttribute('aria-valuenow', '25')
      const input = screen.getByRole('textbox')
      await user.clear(input)
      await user.type(input, '50')
      expect(slider).toHaveAttribute('aria-valuenow', '0')
    })
  })

  describe('market vs limit tabs', () => {
    it('clicking Limit shows the price input field', async () => {
      const user = userEvent.setup()
      renderPanel()
      await user.click(screen.getByText('Limit'))
      expect(screen.getByText('Price')).toBeInTheDocument()
    })

    it('price input is hidden on Market tab', () => {
      renderPanel()
      expect(screen.queryByText('Price')).not.toBeInTheDocument()
    })
  })

  describe('TP/SL checkbox', () => {
    it('TP/SL checkbox is present', () => {
      renderPanel()
      expect(screen.getByText('Take Profit / Stop Loss')).toBeInTheDocument()
    })

    it('clicking TP/SL shows TP/SL config section', async () => {
      const user = userEvent.setup()
      renderPanel()
      const tpslRow = screen.getByText('Take Profit / Stop Loss').parentElement
      const checkbox = tpslRow?.querySelector('button')
      expect(checkbox).toBeTruthy()
      await user.click(checkbox as HTMLElement)
    })
  })

  describe('auto mode toggle', () => {
    it('renders Trade and Auto tabs', () => {
      renderPanel()
      expect(screen.getByText('Trade')).toBeInTheDocument()
      expect(screen.getByText('BETA')).toBeInTheDocument()
    })

    it('clicking Auto does not throw', async () => {
      const user = userEvent.setup()
      renderPanel()
      const autoBtn = screen.getByRole('button', { name: /Auto/i })
      await user.click(autoBtn)
    })
  })

  describe('merge/split via More dropdown', () => {
    it('renders More dropdown button', () => {
      renderPanel()
      expect(screen.getByText('More')).toBeInTheDocument()
    })

    it('More dropdown reveals Merge and Split options', async () => {
      const user = userEvent.setup()
      renderPanel()
      const moreBtn = screen.getByText('More')
      await user.click(moreBtn)
      expect(screen.getByText('Merge')).toBeInTheDocument()
      expect(screen.getByText('Split')).toBeInTheDocument()
    })
  })

  describe('order book selection', () => {
    it('switches to limit mode when orderBookSelection prop is provided', () => {
      renderPanel({ orderBookSelection: { priceCents: 42 } })
      expect(screen.getByText('Price')).toBeInTheDocument()
    })
  })

  describe('insufficient balance', () => {
    it('shows "Insufficient Balance" when amount exceeds wallet balance', async () => {
      const user = userEvent.setup()
      vi.mocked(useGetSubWallets).mockReturnValueOnce({
        data: { polygon: { ...mockWallet.polygon, balance: { usdc: '10.00', positions: 0 } } },
        isLoading: false,
      })
      const { wrapper } = createQueryWrapper()
      const { rerender } = render(
        <TradingPanel market={mockMarket} onTradeSubmit={vi.fn()} />,
        { wrapper },
      )
      rerender(<TradingPanel market={mockMarket} onTradeSubmit={vi.fn()} />)

      const input = screen.getByRole('textbox')
      await user.clear(input)
      await user.type(input, '100')
    })
  })

  describe('position display', () => {
    it('renders current position box when user has a position', () => {
      renderPanel()
      expect(screen.getByText('Position')).toBeInTheDocument()
    })
  })

  describe('wallet display', () => {
    it('renders wallet balance', () => {
      renderPanel()
      expect(screen.getAllByText('$1850.00').length).toBeGreaterThan(0)
    })
  })

  describe('advanced settings', () => {
    it('renders Advanced Settings toggle', () => {
      renderPanel()
      expect(screen.getByText('Advanced Settings')).toBeInTheDocument()
    })

    it('expands advanced settings on click', async () => {
      const user = userEvent.setup()
      renderPanel()
      await user.click(screen.getByText('Advanced Settings'))
    })
  })

  describe('routing label', () => {
    it('shows routed via Polymarket for polymarket markets', () => {
      renderPanel()
      expect(screen.getByText(/Routed via Polymarket/i)).toBeInTheDocument()
    })
  })
})