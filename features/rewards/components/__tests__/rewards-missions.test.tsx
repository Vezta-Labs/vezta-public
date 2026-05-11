import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RewardsMissions } from '../rewards-missions'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import { mockRewardsData } from '@/lib/mock/rewards'
import type { Mission } from '@/lib/types/rewards'

const { missions } = mockRewardsData

describe('RewardsMissions', () => {
  it('renders daily missions section', () => {
    const { wrapper } = createQueryWrapper()
    render(<RewardsMissions missions={missions} />, { wrapper })

    expect(screen.getByText('Daily Missions')).toBeInTheDocument()
  })

  it('renders weekly challenges section', () => {
    const { wrapper } = createQueryWrapper()
    render(<RewardsMissions missions={missions} />, { wrapper })

    expect(screen.getByText('Weekly Challenges')).toBeInTheDocument()
  })

  it('renders all mission cards', () => {
    const { wrapper } = createQueryWrapper()
    render(<RewardsMissions missions={missions} />, { wrapper })

    expect(screen.getByText('Daily Check-In')).toBeInTheDocument()
    expect(screen.getByText('Trade Daily')).toBeInTheDocument()
    expect(screen.getByText('Win a Trade')).toBeInTheDocument()
    expect(screen.getByText('Trade $500+')).toBeInTheDocument()
    expect(screen.getByText('Explore 5 Markets')).toBeInTheDocument()
    expect(screen.getByText('Weekly Volume King')).toBeInTheDocument()
    expect(screen.getByText('Social Butterfly')).toBeInTheDocument()
    expect(screen.getByText('7-Day Streak')).toBeInTheDocument()
  })

  it('does not render empty sections', () => {
    const { wrapper } = createQueryWrapper()
    const dailyOnly: Mission[] = missions.filter((m) => m.type === 'daily')
    render(<RewardsMissions missions={dailyOnly} />, { wrapper })

    expect(screen.getByText('Daily Missions')).toBeInTheDocument()
    expect(screen.queryByText('Weekly Challenges')).not.toBeInTheDocument()
    expect(screen.queryByText('One-Time Achievements')).not.toBeInTheDocument()
  })

  it('renders one-time section for challenge/one_time missions', () => {
    const { wrapper } = createQueryWrapper()
    const oneTimeMissions: Mission[] = [
      {
        id: 'ot-001',
        title: 'First Trade',
        description: 'Complete your first trade',
        reward: 1000,
        progress: 0,
        target: 1,
        completed: false,
        type: 'one_time',
        icon: 'trophy',
      },
    ]
    render(<RewardsMissions missions={oneTimeMissions} />, { wrapper })

    expect(screen.getByText('Achievements')).toBeInTheDocument()
    expect(screen.getByText('First Trade')).toBeInTheDocument()
  })

  it('renders empty state when no missions', () => {
    const { wrapper } = createQueryWrapper()
    const { container } = render(<RewardsMissions missions={[]} />, { wrapper })

    // No section headings should be rendered
    expect(screen.queryByText('Daily Missions')).not.toBeInTheDocument()
    expect(screen.queryByText('Weekly Challenges')).not.toBeInTheDocument()
    expect(screen.queryByText('One-Time Achievements')).not.toBeInTheDocument()
    // Container should have the root div but no sections
    expect(container.firstChild?.childNodes.length).toBe(0)
  })

  it('shows completed status for completed missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<RewardsMissions missions={missions} />, { wrapper })

    // Completed missions should show "Done" in progress text
    const doneElements = screen.getAllByText('Done')
    expect(doneElements.length).toBeGreaterThan(0)
  })

  it('shows Claim All button when there are claimable missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<RewardsMissions missions={missions} />, { wrapper })

    // Claim All with count of completed but unclaimed missions
    expect(screen.getByText(/Claim All \(\d+\)/)).toBeInTheDocument()
  })

  it('does not show Claim All button when no missions are claimable', () => {
    const { wrapper } = createQueryWrapper()
    const noCompleted = missions.filter((m) => !m.completed)
    render(<RewardsMissions missions={noCompleted} />, { wrapper })

    expect(screen.queryByText(/Claim All/)).not.toBeInTheDocument()
  })
})
