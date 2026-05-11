import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  LeaderboardFilters,
  type LeaderboardTimeFilter,
  type LeaderboardTabValue,
  type LeaderboardCategoryFilter,
} from '../leaderboard-filters'

describe('LeaderboardFilters', () => {
  const defaultProps = {
    activeTab: 'kol' as LeaderboardTabValue,
    onTabChange: vi.fn(),
    timeFilter: 'all' as LeaderboardTimeFilter,
    onTimeFilterChange: vi.fn(),
    category: 'all' as LeaderboardCategoryFilter,
    onCategoryChange: vi.fn(),
    search: '',
    onSearchChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function renderFilters(overrides: Partial<typeof defaultProps> = {}) {
    return render(
      <TooltipProvider>
        <LeaderboardFilters {...defaultProps} {...overrides} />
      </TooltipProvider>
    )
  }

  // --- Time period tabs ---

  it('renders all time filter buttons', () => {
    renderFilters()
    expect(screen.getAllByText('All Time').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Last 30 Days').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Last 7 Days').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Last 24 Hours').length).toBeGreaterThan(0)
  })

  // --- SubNav tabs ---

  it('renders sub-nav tabs (KOL, Global, Your Wallets, Tracked)', () => {
    renderFilters()
    expect(screen.getByText('KOL')).toBeInTheDocument()
    expect(screen.getByText('Global')).toBeInTheDocument()
    expect(screen.getByText('Your Wallets')).toBeInTheDocument()
    expect(screen.getByText('Tracked')).toBeInTheDocument()
  })

  it('highlights the active tab', () => {
    renderFilters({ activeTab: 'kol' })
    const kolBtn = screen.getByText('KOL')
    expect(kolBtn.className).toContain('bg-primary')
  })

  it('calls onTabChange when a tab is clicked', async () => {
    const onTabChange = vi.fn()
    renderFilters({ onTabChange })
    const user = userEvent.setup()

    await user.click(screen.getByText('Global'))
    expect(onTabChange).toHaveBeenCalledWith('global')
  })

  // --- Search input ---

  it('renders search input with placeholder based on tab', () => {
    renderFilters({ activeTab: 'kol' })
    expect(screen.getByPlaceholderText('Search KOLs...')).toBeInTheDocument()
  })

  it('shows "Search traders..." placeholder for global tab', () => {
    renderFilters({ activeTab: 'global' })
    expect(screen.getByPlaceholderText('Search traders...')).toBeInTheDocument()
  })

  it('displays current search value', () => {
    renderFilters({ search: 'Crypto' })
    expect(screen.getByDisplayValue('Crypto')).toBeInTheDocument()
  })

  it('calls onSearchChange when typing in search input', async () => {
    const onSearchChange = vi.fn()
    renderFilters({ onSearchChange })
    const user = userEvent.setup()

    const input = screen.getByPlaceholderText('Search KOLs...')
    await user.type(input, 'Alpha')

    expect(onSearchChange).toHaveBeenCalledTimes(5)
    expect(onSearchChange).toHaveBeenLastCalledWith(expect.stringContaining('a'))
  })

  // --- Category tabs ---

  it('renders category tabs including All', () => {
    renderFilters()
    expect(screen.getByText('All')).toBeInTheDocument()
    expect(screen.getByText('Sports')).toBeInTheDocument()
    expect(screen.getByText('Crypto')).toBeInTheDocument()
    expect(screen.getByText('Politics')).toBeInTheDocument()
  })

  it('calls onCategoryChange when a category tab is clicked', async () => {
    const onCategoryChange = vi.fn()
    renderFilters({ onCategoryChange })
    const user = userEvent.setup()

    await user.click(screen.getByText('Politics'))
    expect(onCategoryChange).toHaveBeenCalledWith('politics')
  })
})
