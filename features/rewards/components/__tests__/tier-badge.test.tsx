import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TierBadge } from '../tier-badge'
import type { RewardTier } from '@/lib/types/rewards'

describe('TierBadge', () => {
  const tiers: RewardTier[] = ['bronze', 'silver', 'gold', 'diamond']

  it.each(tiers)('renders %s tier label', (tier) => {
    render(<TierBadge tier={tier} />)

    const label = tier.charAt(0).toUpperCase() + tier.slice(1)
    expect(screen.getByText(label)).toBeInTheDocument()
  })

  it('renders bronze tier with correct label', () => {
    render(<TierBadge tier="bronze" />)
    expect(screen.getByText('Bronze')).toBeInTheDocument()
  })

  it('renders silver tier with correct label', () => {
    render(<TierBadge tier="silver" />)
    expect(screen.getByText('Silver')).toBeInTheDocument()
  })

  it('renders gold tier with correct label', () => {
    render(<TierBadge tier="gold" />)
    expect(screen.getByText('Gold')).toBeInTheDocument()
  })

  it('renders diamond tier with correct label', () => {
    render(<TierBadge tier="diamond" />)
    expect(screen.getByText('Diamond')).toBeInTheDocument()
  })
})
