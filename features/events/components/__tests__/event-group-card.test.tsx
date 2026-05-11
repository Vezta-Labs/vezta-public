import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EventGroupCard } from '../event-group-card'
import type { EventGroup } from '@/lib/types'

// Mock next/image
vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...props} />
  ),
}))

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}))

// Mock formatUsd
vi.mock('@/lib/utils', async () => {
  const actual = await vi.importActual<typeof import('@/lib/utils')>('@/lib/utils')
  return {
    ...actual,
    formatUsd: (val: number) => `$${(val / 1_000_000).toFixed(1)}M`,
  }
})

const mockEvent: EventGroup = {
  id: 'evt-001',
  slug: '2028-us-presidential-election',
  title: '2028 US Presidential Election',
  description: 'Who will win the 2028 United States Presidential Election?',
  imageUrl: '/cover/1.png',
  category: 'Politics',
  source: 'polymarket',
  outcomes: [
    { id: 'out-001', title: 'Donald Trump', probability: 0.42, color: '#EF4444', imageUrl: '', marketId: 'mkt-001', marketSlug: 'will-trump-win-2028', volume: 48500000, liquidity: 3200000, change24h: -0.5, sparklineData: [0.42] },
    { id: 'out-002', title: 'Kamala Harris', probability: 0.28, color: '#3B82F6', imageUrl: '', marketId: 'mkt-020', marketSlug: 'will-harris-win-2028', volume: 35200000, liquidity: 2800000, change24h: 2.0, sparklineData: [0.28] },
    { id: 'out-003', title: 'Ron DeSantis', probability: 0.12, color: '#F97316', imageUrl: '', marketId: 'mkt-011', marketSlug: 'will-desantis-win-2028', volume: 19400000, liquidity: 1600000, change24h: 0.5, sparklineData: [0.12] },
  ],
  totalVolume: 124100000,
  totalLiquidity: 28400000,
  closesAt: '2028-11-05T00:00:00Z',
  status: 'active',
}

describe('EventGroupCard', () => {
  function renderCard(event: EventGroup = mockEvent) {
    return render(<EventGroupCard event={event} />)
  }

  // --- Basic rendering ---

  it('renders the event title', () => {
    renderCard()
    expect(screen.getByText('2028 US Presidential Election')).toBeInTheDocument()
  })

  it('renders the event description', () => {
    renderCard()
    expect(screen.getByText('Who will win the 2028 United States Presidential Election?')).toBeInTheDocument()
  })

  it('renders the category badge', () => {
    renderCard()
    expect(screen.getByText('Politics')).toBeInTheDocument()
  })

  it('renders outcome count', () => {
    renderCard()
    expect(screen.getByText('3 outcomes')).toBeInTheDocument()
  })

  it('renders total volume formatted', () => {
    renderCard()
    expect(screen.getByText('$124.1M')).toBeInTheDocument()
  })

  it('renders closing date', () => {
    renderCard()
    expect(screen.getByText(/Nov 5, 2028/)).toBeInTheDocument()
  })

  // --- Image ---

  it('renders the event image when imageUrl is provided', () => {
    renderCard()
    const img = screen.getByAltText('2028 US Presidential Election')
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute('src', '/cover/1.png')
  })

  it('renders a fallback div when imageUrl is empty', () => {
    renderCard({ ...mockEvent, imageUrl: '' })
    // No img element should be present
    expect(screen.queryByAltText('2028 US Presidential Election')).not.toBeInTheDocument()
  })

  // --- Link ---

  it('links to the correct event page', () => {
    renderCard()
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '/event/2028-us-presidential-election')
  })

  // --- Different categories ---

  it('renders Sports category', () => {
    renderCard({
      ...mockEvent,
      id: 'evt-002',
      title: 'FIFA World Cup',
      category: 'Sports',
    })
    expect(screen.getByText('Sports')).toBeInTheDocument()
  })

  it('renders Economics category', () => {
    renderCard({
      ...mockEvent,
      id: 'evt-003',
      title: 'Fed Rate Decision',
      category: 'Economics',
    })
    expect(screen.getByText('Economics')).toBeInTheDocument()
  })

  // --- Outcomes count for different events ---

  it('renders correct outcome count for event with 2 outcomes', () => {
    renderCard({
      ...mockEvent,
      outcomes: mockEvent.outcomes.slice(0, 2),
    })
    expect(screen.getByText('2 outcomes')).toBeInTheDocument()
  })

  it('renders correct outcome count for event with 1 outcome', () => {
    renderCard({
      ...mockEvent,
      outcomes: mockEvent.outcomes.slice(0, 1),
    })
    expect(screen.getByText('1 outcomes')).toBeInTheDocument()
  })

  // --- Date formatting ---

  it('formats closing date correctly for a near-term event', () => {
    renderCard({
      ...mockEvent,
      closesAt: '2026-03-20T00:00:00Z',
    })
    expect(screen.getByText(/Mar 20, 2026/)).toBeInTheDocument()
  })

  // --- Volume formatting ---

  it('formats volume for smaller amounts', () => {
    renderCard({
      ...mockEvent,
      totalVolume: 15600000,
    })
    expect(screen.getByText('$15.6M')).toBeInTheDocument()
  })
})
