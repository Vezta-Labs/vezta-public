import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { ResolvedTable } from '../resolved-table'

const mockPush = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
  }),
}))

vi.mock('next/font/local', () => ({
  __esModule: true,
  default: () => ({
    style: { fontFamily: 'stubbed-font' },
  }),
}))

const mockUseGetResolved = vi.fn()

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetResolved: (...args: unknown[]) => mockUseGetResolved(...args),
}))

vi.mock('@/components/pnl-card/share-pnl-button', () => ({
  SharePnlButton: () => <button type="button" data-testid="share-pnl">Share</button>,
}))

function baseResolved(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'pos-res-1',
    marketId: 'mkt-1',
    marketTitle: 'Test market title',
    marketImageUrl: 'https://example.com/img.png',
    marketSlug: 'test-market',
    side: 'yes',
    shares: 100,
    entryPrice: 0.45,
    resolution: 'yes',
    payout: 100,
    realizedPnl: 55,
    realizedPnlPercent: 12.3,
    source: 'polymarket',
    chain: 'polygon',
    resolvedAt: '2026-03-01T12:00:00.000Z',
    claimed: false,
    ...overrides,
  }
}

describe('ResolvedTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseGetResolved.mockReturnValue({
      data: { positions: [baseResolved()] },
      isLoading: false,
    })
  })

  function renderComponent(onClaimClick?: (position: unknown) => void) {
    const { wrapper } = createQueryWrapper()
    return render(<ResolvedTable onClaimClick={onClaimClick} />, { wrapper })
  }

  it('renders parity headers with Active Positions', () => {
    renderComponent()
    expect(screen.getByText('Market')).toBeInTheDocument()
    expect(screen.getByText('Side')).toBeInTheDocument()
    expect(screen.getByText('Shares')).toBeInTheDocument()
    expect(screen.getByText('Entry Price')).toBeInTheDocument()
    expect(screen.getByText('Current Price')).toBeInTheDocument()
    expect(screen.getByText('Value')).toBeInTheDocument()
    expect(screen.getByText('Realized PnL')).toBeInTheDocument()
    expect(screen.getByText('TP / SL')).toBeInTheDocument()
    expect(screen.getByText('Actions')).toBeInTheDocument()
  })

  it('shows settlement current price 100.0¢ when side matches resolution (winner)', () => {
    mockUseGetResolved.mockReturnValue({
      data: {
        positions: [
          baseResolved({
            side: 'yes',
            resolution: 'yes',
          }),
        ],
      },
      isLoading: false,
    })
    renderComponent()
    expect(screen.getByText('100.0¢')).toBeInTheDocument()
  })

  it('shows settlement current price 0.0¢ when side loses', () => {
    mockUseGetResolved.mockReturnValue({
      data: {
        positions: [
          baseResolved({
            side: 'yes',
            resolution: 'no',
          }),
        ],
      },
      isLoading: false,
    })
    renderComponent()
    expect(screen.getByText('0.00¢')).toBeInTheDocument()
  })

  it('shows em dash for current price when resolution is pending', () => {
    mockUseGetResolved.mockReturnValue({
      data: {
        positions: [
          baseResolved({
            resolution: 'pending',
          }),
        ],
      },
      isLoading: false,
    })
    renderComponent()
    const row = screen.getByText('Test market title').closest('tr')
    expect(row).not.toBeNull()
    expect(row?.textContent).toContain('—')
  })

  it('shows PENDING outcome badge when resolution is pending', () => {
    mockUseGetResolved.mockReturnValue({
      data: {
        positions: [
          baseResolved({
            resolution: 'pending',
          }),
        ],
      },
      isLoading: false,
    })
    renderComponent()
    expect(screen.getByText('PENDING')).toBeInTheDocument()
  })

  it('invokes onClaimClick when Claim is pressed', async () => {
    const user = userEvent.setup()
    const onClaim = vi.fn()
    renderComponent(onClaim)
    await user.click(screen.getByRole('button', { name: 'Claim' }))
    expect(onClaim).toHaveBeenCalledTimes(1)
    expect(onClaim.mock.calls[0][0]).toMatchObject({ id: 'pos-res-1' })
  })

  it('navigates to market when row is clicked', async () => {
    const user = userEvent.setup()
    renderComponent()
    await user.click(screen.getByText('Test market title'))
    expect(mockPush).toHaveBeenCalledWith('/market/test-market')
  })

  it('renders share control', () => {
    renderComponent()
    expect(screen.getByTestId('share-pnl')).toBeInTheDocument()
  })

  describe('empty and loading', () => {
    it('shows empty message when no positions', () => {
      mockUseGetResolved.mockReturnValue({
        data: { positions: [] },
        isLoading: false,
      })
      renderComponent()
      expect(screen.getByText('No resolved positions')).toBeInTheDocument()
    })

    it('shows loading spinner when loading', () => {
      mockUseGetResolved.mockReturnValue({
        data: undefined,
        isLoading: true,
      })
      const { wrapper } = createQueryWrapper()
      const { container } = render(<ResolvedTable />, { wrapper })
      expect(container.querySelector('.animate-spin')).toBeInTheDocument()
    })
  })
})
