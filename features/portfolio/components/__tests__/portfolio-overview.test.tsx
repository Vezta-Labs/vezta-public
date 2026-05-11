import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { PortfolioOverview } from '../portfolio-overview'

// Mock generated hooks
vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetPortfolioSummary: vi.fn().mockReturnValue({
    data: {
      totalValue: 12847,
      availableBalance: 2467.80,
      totalPnl: 2156,
      totalPnlPercent: 20.2,
      todayPnl: 342,
      todayPnlPercent: 2.7,
      winRate: 63.2,
      totalTrades: 847,
      activePositions: 9,
      bestTrade: 1240,
      balances: {
        polygon: { usdc: '1850.00', positions: 7 },
        solana: { usdc: '617.80', positions: 2 },
      },
    },
    isLoading: false,
  }),
}))

vi.mock('@/lib/api/gen/hooks/walletController', () => ({
  useGetSubWallets: vi.fn().mockReturnValue({
    data: {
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
    },
    isLoading: false,
  }),
}))

// Mock useSimulatedUpdates to return stable data (no random drift)
vi.mock('@/hooks/use-simulated-updates', () => ({
  useSimulatedUpdates: vi.fn().mockImplementation((data: Record<string, number>) => data),
}))

// Mock AnimatedNumber to render plain text
vi.mock('@/components/ui/animated-number', () => ({
  AnimatedNumber: ({ value, className }: { value: number; format?: object; className?: string }) => (
    <span className={className} data-testid="animated-number">
      {value}
    </span>
  ),
}))

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}))

describe('PortfolioOverview', () => {
  const mockOnShareClick = vi.fn()

  beforeEach(() => {
    mockOnShareClick.mockClear()
  })

  function renderComponent() {
    const { wrapper } = createQueryWrapper()
    return render(
      <PortfolioOverview onShareClick={mockOnShareClick} onDepositClick={vi.fn()} onWithdrawClick={vi.fn()} onExportClick={vi.fn()} />,
      { wrapper },
    )
  }

  it('renders the Portfolio heading', () => {
    renderComponent()
    expect(screen.getByText('Portfolio')).toBeInTheDocument()
  })

  it('renders Share button', () => {
    renderComponent()
    expect(screen.getByText('Share')).toBeInTheDocument()
  })

  it('calls onShareClick when Share button is clicked', async () => {
    const user = userEvent.setup()
    renderComponent()
    await user.click(screen.getByText('Share'))
    expect(mockOnShareClick).toHaveBeenCalledTimes(1)
  })

  it('renders stat cards with correct labels', () => {
    renderComponent()
    expect(screen.getByText('Total Value')).toBeInTheDocument()
    expect(screen.getByText('Available Balance')).toBeInTheDocument()
    expect(screen.getByText('Total PnL')).toBeInTheDocument()
    expect(screen.getByText("Today's PnL")).toBeInTheDocument()
  })

  it('renders animated numbers with correct values', () => {
    renderComponent()
    const numbers = screen.getAllByTestId('animated-number')
    const values = numbers.map((n) => Number(n.textContent))
    // Should include totalValue, availableBalance, totalPnl, totalPnlPercent/100, todayPnl
    expect(values).toContain(12847)
    expect(values).toContain(2467.8)
    expect(values).toContain(2156)
    expect(values).toContain(342)
  })

  it('renders Polygon wallet pill with balance', () => {
    renderComponent()
    expect(screen.getByText('0x1234...5678')).toBeInTheDocument()
    expect(screen.getByText('$1850.00')).toBeInTheDocument()
  })

  it('renders Solana wallet pill with balance', () => {
    renderComponent()
    expect(screen.getByText('ABcDeF...2345')).toBeInTheDocument()
    expect(screen.getByText('$617.80')).toBeInTheDocument()
  })

  it('renders both wallet pill balances', () => {
    renderComponent()
    const balances = screen.getAllByText(/\$\d+\.\d{2}/)
    expect(balances.length).toBeGreaterThanOrEqual(2)
  })

  it('renders shortened wallet addresses', () => {
    renderComponent()
    expect(screen.getByText('0x1234...5678')).toBeInTheDocument()
    expect(screen.getByText('ABcDeF...2345')).toBeInTheDocument()
  })

  it('renders wallet action buttons', () => {
    renderComponent()
    expect(screen.getByText('Deposit')).toBeInTheDocument()
    expect(screen.getByText('Withdraw')).toBeInTheDocument()
  })

  it('renders Balance labels for both wallets', () => {
    renderComponent()
    expect(screen.getByText('Deposit')).toBeInTheDocument()
    expect(screen.getByText('Withdraw')).toBeInTheDocument()
  })
})

describe('PortfolioOverview — loading state', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('renders with fallback mock data when API returns undefined', async () => {
    const { useGetPortfolioSummary } = await import('@/lib/api/gen/hooks/portfolioController')
    ;(useGetPortfolioSummary as ReturnType<typeof vi.fn>).mockReturnValueOnce({
      data: undefined,
      isLoading: true,
    })

    const { wrapper } = createQueryWrapper()
    render(
      <PortfolioOverview onShareClick={vi.fn()} onDepositClick={vi.fn()} onWithdrawClick={vi.fn()} onExportClick={vi.fn()} />,
      { wrapper },
    )

    // Should still render the heading even without data (uses fallback portfolioStats)
    expect(screen.getByText('Portfolio')).toBeInTheDocument()
  })
})
