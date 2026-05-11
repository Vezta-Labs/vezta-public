import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MissionCard } from '../mission-card'
import { createQueryWrapper } from '@/test-utils/query-wrapper'
import type { Mission } from '@/lib/types/rewards'

const completedMission: Mission = {
  id: 'mis-001',
  title: 'Daily Login',
  description: 'Log in to Vezta Terminal',
  reward: 50,
  progress: 1,
  target: 1,
  completed: true,
  type: 'daily',
  icon: 'log-in',
}

const completedAndClaimedMission: Mission = {
  id: 'mis-002',
  title: 'Trade Daily',
  description: 'Place at least 1 trade today',
  reward: 100,
  progress: 1,
  target: 1,
  completed: true,
  claimed: true,
  type: 'daily',
  icon: 'arrow-right-left',
}

const incompleteMission: Mission = {
  id: 'mis-004',
  title: 'Trade $500+',
  description: 'Trade at least $500 in volume today',
  reward: 150,
  progress: 320,
  target: 500,
  completed: false,
  type: 'daily',
  icon: 'dollar-sign',
}

const weeklyMission: Mission = {
  id: 'mis-006',
  title: 'Weekly Volume King',
  description: 'Trade $5,000+ this week',
  reward: 500,
  progress: 3200,
  target: 5000,
  completed: false,
  type: 'weekly',
  icon: 'crown',
}

describe('MissionCard', () => {
  it('renders mission title and description', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedMission} />, { wrapper })

    expect(screen.getByText('Daily Login')).toBeInTheDocument()
    expect(screen.getByText('Log in to Vezta Terminal')).toBeInTheDocument()
  })

  it('renders reward amount', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedMission} />, { wrapper })

    expect(screen.getByText('+50 pts')).toBeInTheDocument()
  })

  it('renders type badge for daily missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedMission} />, { wrapper })

    expect(screen.getByText('Daily')).toBeInTheDocument()
  })

  it('renders type badge for weekly missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={weeklyMission} />, { wrapper })

    expect(screen.getByText('Weekly')).toBeInTheDocument()
  })

  it('shows "Done" in progress text for completed but unclaimed missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedMission} />, { wrapper })

    // "Done" appears in progress text (right side shows Claim button instead)
    expect(screen.getByText('Done')).toBeInTheDocument()
  })

  it('shows "Done" status for completed and claimed missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedAndClaimedMission} />, { wrapper })

    // "Done" appears in both progress text and status indicator
    const doneElements = screen.getAllByText('Done')
    expect(doneElements.length).toBe(2)
  })

  it('shows progress fraction for incomplete missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={incompleteMission} />, { wrapper })

    expect(screen.getByText('320/500')).toBeInTheDocument()
  })

  it('shows "In Progress" text for incomplete missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={incompleteMission} />, { wrapper })

    expect(screen.getByText('In Progress')).toBeInTheDocument()
  })

  it('shows Claim button for completed but unclaimed missions', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={completedMission} />, { wrapper })

    expect(screen.getByText('Claim')).toBeInTheDocument()
  })

  it('renders large reward amounts correctly', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={weeklyMission} />, { wrapper })

    expect(screen.getByText('+500 pts')).toBeInTheDocument()
  })

  it('shows weekly mission progress', () => {
    const { wrapper } = createQueryWrapper()
    render(<MissionCard mission={weeklyMission} />, { wrapper })

    expect(screen.getByText('3200/5000')).toBeInTheDocument()
  })
})
