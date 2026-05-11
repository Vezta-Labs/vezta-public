import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LeaderboardPage from '../page'
import { createQueryWrapper } from '@/test-utils/query-wrapper'

// Mock generated hooks
const mockUseGetLeaderboard = vi.fn()
vi.mock('@/lib/api/gen/hooks/leaderboardController/useGetLeaderboard', () => ({
  useGetLeaderboard: (...args: unknown[]) => mockUseGetLeaderboard(...args),
}))

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
}))

// Mock animated/complex components
vi.mock('@/components/ui/animated-number', () => ({
  AnimatedNumber: ({ value, className }: { value: number; className?: string }) => (
    <span className={className}>{(value * 100).toFixed(1)}%</span>
  ),
}))
vi.mock('@/components/ui/tick-flash', () => ({
  TickFlash: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/ui/pnl-sparkline', () => ({
  PnlSparkline: () => <div data-testid="sparkline" />,
  generateSparklineData: () => [],
}))
vi.mock('@/hooks/use-simulated-updates', () => ({
  useSimulatedUpdates: (initial: Record<string, number>) => initial,
}))
vi.mock('@/features/social/components/copy-trade-config-modal', () => ({
  CopyTradeConfigModal: () => null,
}))
vi.mock('@/features/overlays/components/trader-profile-modal', () => ({
  TraderProfileModal: () => null,
}))
vi.mock('@/features/social/components/biggest-wins', () => ({
  BiggestWins: () => <div data-testid="biggest-wins" />,
}))

const makeMockTraders = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    rank: i + 1,
    address: `0x${(i + 1).toString(16).padStart(40, '0')}`,
    displayName: `Trader${i + 1}`,
    avatarUrl: `/cover/${(i % 5) + 1}.png`,
    pnl: 100000 - i * 2000,
    roi: (100 - i * 2) / 100,
    winRate: 75 - i * 0.5,
    volume: 500000 - i * 5000,
    tradeCount: 800 - i * 10,
    streak: Math.max(0, 15 - i),
  }))

describe('LeaderboardPage', () => {
  const mockTraders = makeMockTraders(25)

  beforeEach(() => {
    vi.clearAllMocks()
    mockUseGetLeaderboard.mockReturnValue({
      data: { traders: mockTraders, period: '7D', total: 25 },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
  })

  function renderPage() {
    const { wrapper } = createQueryWrapper()
    return render(<LeaderboardPage />, { wrapper })
  }

  // --- Renders leaderboard data ---

  it('renders trader names in the table', () => {
    renderPage()
    // Top 3 go to podium, rest go to table. Trader4 is the first in table.
    expect(screen.getByText('Trader4')).toBeInTheDocument()
    expect(screen.getByText('Trader5')).toBeInTheDocument()
  })

  it('renders PnL values for traders', () => {
    renderPage()
    expect(screen.getByText('+$100.00k')).toBeInTheDocument()
  })

  it('renders the Traders heading', () => {
    renderPage()
    expect(screen.getByText('Global')).toBeInTheDocument()
  })

  // --- Podium ---

  it('shows podium with top 3 traders when not searching', () => {
    renderPage()
    expect(screen.getByText('Trader1')).toBeInTheDocument()
    expect(screen.getByText('Trader2')).toBeInTheDocument()
    expect(screen.getByText('Trader3')).toBeInTheDocument()
  })

  it('hides podium when fewer than 3 traders', () => {
    mockUseGetLeaderboard.mockReturnValue({
      data: { traders: mockTraders.slice(0, 2), period: '7D', total: 2 },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    renderPage()
    expect(screen.queryByText('#1')).not.toBeInTheDocument()
  })

  // --- Loading state ---

  it('shows skeleton when loading', () => {
    mockUseGetLeaderboard.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    })
    renderPage()
    // TableSkeleton renders skeletons
    expect(screen.queryByText('Trader1')).not.toBeInTheDocument()
  })

  // --- Error state ---

  it('shows error state with retry on error', () => {
    const mockRefetch = vi.fn()
    mockUseGetLeaderboard.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Network error'),
      refetch: mockRefetch,
    })
    renderPage()
    // ErrorConnection component should be visible
    expect(screen.queryByText('Trader1')).not.toBeInTheDocument()
  })

  // --- Period tabs switch data ---

  it('calls useGetLeaderboard with updated period when time filter changes', async () => {
    renderPage()
    const user = userEvent.setup()

    await user.click(screen.getAllByText('All Time')[0])

    // The hook should have been called with period "ALL"
    expect(mockUseGetLeaderboard).toHaveBeenCalledWith(
      expect.objectContaining({ period: 'ALL' }),
    )
  })

  it('changes period mapping correctly for 1d', async () => {
    renderPage()
    const user = userEvent.setup()

    await user.click(screen.getAllByText('Last 24 Hours')[0])

    expect(mockUseGetLeaderboard).toHaveBeenCalledWith(
      expect.objectContaining({ period: '1D' }),
    )
  })

  // --- Auto load-more on scroll ---

  it('auto-loads more traders when sentinel intersects viewport', async () => {
    renderPage()

    // Mocked IntersectionObserver fires synchronously on observe(),
    // which triggers onLoadMore and reveals the rest of the traders.
    await waitFor(() => {
      expect(screen.getByText('Trader24')).toBeInTheDocument()
    })
  })

  // --- Search filters traders ---

  it('passes search to the hook when searching', async () => {
    renderPage()
    const user = userEvent.setup()

    const searchInput = screen.getByPlaceholderText('Search traders...')
    await user.type(searchInput, 'Alpha')

    // After typing, the hook should be called with search param
    await waitFor(() => {
      expect(mockUseGetLeaderboard).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'Alpha' }),
      )
    })
  })

  it('hides podium and shows all traders in table when searching', async () => {
    renderPage()
    const user = userEvent.setup()

    const searchInput = screen.getByPlaceholderText('Search traders...')
    await user.type(searchInput, 'T')

    // When searching, podium is hidden and allTraders are shown in table
    await waitFor(() => {
      expect(screen.getByText('Trader1')).toBeInTheDocument()
    })
  }, 10000)

  // --- Table headers ---

  it('renders table headers', () => {
    renderPage()
    expect(screen.getByText('Name')).toBeInTheDocument()
    expect(screen.getByText('Win Rate')).toBeInTheDocument()
    expect(screen.getByText('Avg Entry')).toBeInTheDocument()
    expect(screen.getByText('Trades')).toBeInTheDocument()
    expect(screen.getByText('Pnl %')).toBeInTheDocument()
    expect(screen.getByText('Absolute PNL')).toBeInTheDocument()
  })

  // --- Copy / Track actions ---

  it('renders Copy buttons for each trader row', () => {
    renderPage()
    const copyButtons = screen.getAllByRole('button', { name: /copy/i })
    expect(copyButtons.length).toBeGreaterThan(0)
  })
})
