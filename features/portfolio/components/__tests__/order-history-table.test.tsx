import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { OrderHistoryTable } from '../order-history-table'

vi.mock('@/lib/api/gen/hooks/portfolioController', () => ({
  useGetOrderHistory: vi.fn().mockReturnValue({
    data: {
      orders: [
        {
          id: 'ord-001',
          marketId: 'mkt-001',
          marketTitle: 'Will Trump win the 2028 Presidential Election?',
          marketImageUrl: '/cover/1.png',
          marketSlug: 'trump-2028-presidential-election',
          side: 'yes',
          type: 'market',
          amount: 2400,
          price: 0.38,
          total: 912,
          status: 'filled',
          source: 'polymarket',
          chain: 'polygon',
          createdAt: '2026-02-10T14:30:00Z',
          txHash: '5xF9abcdkL2mEfGh',
        },
        {
          id: 'ord-002',
          marketId: 'mkt-005',
          marketTitle: 'Ethereum staking ETF approved by SEC in 2026?',
          marketImageUrl: '/cover/5.png',
          marketSlug: 'ethereum-staking-etf-sec-2026',
          side: 'no',
          type: 'limit',
          amount: 500,
          price: 0.70,
          total: 350,
          status: 'pending',
          source: 'kalshi',
          chain: 'solana',
          createdAt: '2026-03-01T10:00:00Z',
          txHash: '7kR2xyzwPQ9sABCD',
        },
        {
          id: 'ord-003',
          marketId: 'mkt-003',
          marketTitle: 'Fed cuts rates by June 2026?',
          marketImageUrl: '/cover/3.png',
          marketSlug: 'fed-cuts-rates-june-2026',
          side: 'yes',
          type: 'limit',
          amount: 300,
          price: 0.45,
          total: 135,
          status: 'cancelled',
          source: 'polymarket',
          chain: 'polygon',
          createdAt: '2026-02-28T08:00:00Z',
          txHash: '9mT4uvwxAB3cDEFG',
        },
      ],
    },
    isLoading: false,
  }),
}))

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string } & Record<string, unknown>) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

describe('OrderHistoryTable', () => {
  function renderComponent() {
    const { wrapper } = createQueryWrapper()
    return render(<OrderHistoryTable />, { wrapper })
  }

  describe('table structure', () => {
    it('renders table headers', () => {
      renderComponent()
      expect(screen.getByText('Date')).toBeInTheDocument()
      expect(screen.getByText('Market')).toBeInTheDocument()
      expect(screen.getByText('Side')).toBeInTheDocument()
      expect(screen.getByText('Type')).toBeInTheDocument()
      expect(screen.getByText('Amount')).toBeInTheDocument()
      expect(screen.getByText('Price')).toBeInTheDocument()
      expect(screen.getByText('Total')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('TX')).toBeInTheDocument()
    })
  })

  describe('order rows', () => {
    it('renders order market titles', () => {
      renderComponent()
      expect(screen.getByText('Will Trump win the 2028 Presidential Election?')).toBeInTheDocument()
      expect(screen.getByText('Ethereum staking ETF approved by SEC in 2026?')).toBeInTheDocument()
      expect(screen.getByText('Fed cuts rates by June 2026?')).toBeInTheDocument()
    })

    it('renders side badges for yes and no', () => {
      renderComponent()
      const yesBadges = screen.getAllByText('yes')
      const noBadges = screen.getAllByText('no')
      expect(yesBadges.length).toBe(2) // ord-001 and ord-003
      expect(noBadges.length).toBe(1) // ord-002
    })

    it('renders order type badges', () => {
      renderComponent()
      expect(screen.getAllByText('market').length).toBe(1)
      expect(screen.getAllByText('limit').length).toBe(2)
    })

    it('renders amounts', () => {
      renderComponent()
      expect(screen.getByText('2,400')).toBeInTheDocument()
      expect(screen.getByText('500')).toBeInTheDocument()
      expect(screen.getByText('300')).toBeInTheDocument()
    })

    it('renders prices in cents', () => {
      renderComponent()
      expect(screen.getByText(/38\.0/)).toBeInTheDocument()
      expect(screen.getByText(/70\.0/)).toBeInTheDocument()
      expect(screen.getByText(/45\.0/)).toBeInTheDocument()
    })

    it('renders totals in USD', () => {
      renderComponent()
      expect(screen.getByText('$912')).toBeInTheDocument()
      expect(screen.getByText('$350')).toBeInTheDocument()
      expect(screen.getByText('$135')).toBeInTheDocument()
    })
  })

  describe('status badges', () => {
    it('renders filled status badge', () => {
      renderComponent()
      expect(screen.getByText('filled')).toBeInTheDocument()
    })

    it('renders pending status badge', () => {
      renderComponent()
      expect(screen.getByText('pending')).toBeInTheDocument()
    })

    it('renders cancelled status badge', () => {
      renderComponent()
      expect(screen.getByText('cancelled')).toBeInTheDocument()
    })

    it('applies correct styles to filled badge (green)', () => {
      renderComponent()
      const filledBadge = screen.getByText('filled')
      expect(filledBadge.className).toContain('text-success')
    })

    it('applies correct styles to cancelled badge (red)', () => {
      renderComponent()
      const cancelledBadge = screen.getByText('cancelled')
      expect(cancelledBadge.className).toContain('text-destructive')
    })

    it('applies correct styles to pending badge (yellow)', () => {
      renderComponent()
      const pendingBadge = screen.getByText('pending')
      expect(pendingBadge.className).toContain('text-yellow-500')
    })
  })

  describe('transaction links', () => {
    it('renders truncated transaction hashes for non-pending orders', () => {
      renderComponent()
      expect(screen.getByText('5xF9abcd…')).toBeInTheDocument()
      expect(screen.getByText('9mT4uvwx…')).toBeInTheDocument()
    })

    it('links to correct chain explorer based on order chain', () => {
      renderComponent()
      const links = screen.getAllByRole('link')
      expect(links.length).toBeGreaterThanOrEqual(2)
      // ord-001: polygon chain → polygonscan
      expect(links.find(l => l.getAttribute('href')?.includes('5xF9abcdkL2mEfGh'))?.getAttribute('href')).toContain('https://polygonscan.com/tx/')
      // ord-003: polygon chain → polygonscan
      expect(links.find(l => l.getAttribute('href')?.includes('9mT4uvwxAB3cDEFG'))?.getAttribute('href')).toContain('https://polygonscan.com/tx/')
    })

    it('opens links in new tab', () => {
      renderComponent()
      const links = screen.getAllByRole('link').filter((link) =>
        link.getAttribute('href')?.includes('/tx/'),
      )
      links.forEach((link) => {
        expect(link.getAttribute('target')).toBe('_blank')
        expect(link.getAttribute('rel')).toContain('noopener')
      })
    })
  })

  describe('date formatting', () => {
    it('renders dates in short month + day format', () => {
      renderComponent()
      expect(screen.getByText('Feb 10')).toBeInTheDocument()
      expect(screen.getByText('Mar 1')).toBeInTheDocument()
      expect(screen.getByText('Feb 28')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows empty message when no orders', async () => {
      const { useGetOrderHistory } = await import('@/lib/api/gen/hooks/portfolioController')
      ;(useGetOrderHistory as ReturnType<typeof vi.fn>).mockReturnValueOnce({
        data: { orders: [] },
        isLoading: false,
      })

      const { wrapper } = createQueryWrapper()
      render(<OrderHistoryTable />, { wrapper })
      expect(screen.getByText('No order history')).toBeInTheDocument()
    })
  })

  describe('loading state', () => {
    it('shows loading spinner when data is loading', async () => {
      const { useGetOrderHistory } = await import('@/lib/api/gen/hooks/portfolioController')
      ;(useGetOrderHistory as ReturnType<typeof vi.fn>).mockReturnValueOnce({
        data: undefined,
        isLoading: true,
      })

      const { wrapper } = createQueryWrapper()
      const { container } = render(<OrderHistoryTable />, { wrapper })
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
    })
  })
})
