import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StreakDisplay } from '../streak-display'

describe('StreakDisplay', () => {
  it('renders the streak count', () => {
    render(<StreakDisplay streak={7} />)

    expect(screen.getByText('7 Day Streak')).toBeInTheDocument()
  })

  it('renders motivational text', () => {
    render(<StreakDisplay streak={7} />)

    expect(screen.getByText('Keep trading to maintain streak!')).toBeInTheDocument()
  })

  it('renders zero streak', () => {
    render(<StreakDisplay streak={0} />)

    expect(screen.getByText('0 Day Streak')).toBeInTheDocument()
  })

  it('renders large streak values', () => {
    render(<StreakDisplay streak={365} />)

    expect(screen.getByText('365 Day Streak')).toBeInTheDocument()
  })

  it('renders streak of 1', () => {
    render(<StreakDisplay streak={1} />)

    expect(screen.getByText('1 Day Streak')).toBeInTheDocument()
  })
})
