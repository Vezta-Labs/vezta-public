import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '@/src/mocks/node'
import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { fill, priority, ...rest } = props
    return <img {...rest} />
  },
}))

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: { children: React.ReactNode }) => <div {...props}>{children}</div>,
    h1: ({ children, ...props }: { children: React.ReactNode }) => <h1 {...props}>{children}</h1>,
    a: ({ children, ...props }: { children: React.ReactNode }) => <a {...props}>{children}</a>,
  },
}))

vi.mock('@/hooks/use-google-auth', () => ({
  useGoogleAuth: () => ({
    loginWithGoogle: vi.fn().mockResolvedValue({ id: 'test-user' }),
    state: 'idle',
    reset: vi.fn(),
    isConfigured: true,
  }),
}))

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
  },
}))

import { api } from '@/lib/api/client'
import WaitlistPortfolioPage from '../page'

const mockApi = api as ReturnType<typeof vi.fn>

const mockPortfolioData = {
  email: 'test@example.com',
  position: 42,
  status: 'PENDING_TWEET',
  referralCode: 'WZ4K7M',
  referralLink: 'https://vezta.io/r/WZ4K7M',
  totalPoints: 150,
  tier: 'bronze',
  tierProgress: 0.03,
  nextTierPoints: 5000,
  linkedToAccount: true,
  referralStats: { l1Count: 1, l2Count: 0, l3Count: 0 },
  referralTree: [],
}

describe('WaitlistPortfolioPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPush.mockClear()
  })

  it('shows loading state initially', () => {
    mockApi.get.mockReturnValue(new Promise(() => {}))
    render(<WaitlistPortfolioPage />)
    expect(document.querySelector('.animate-spin')).toBeTruthy()
  })

  it('shows auth required state when API returns 401', async () => {
    mockApi.get.mockRejectedValue({ statusCode: 401, message: 'Unauthorized' })
    render(<WaitlistPortfolioPage />)

    await waitFor(() => {
      expect(
        screen.getByText('Connect your Google account to access your waitlist portfolio and track your referral points.'),
      ).toBeInTheDocument()
    })
  })

  it('shows no entry state when API returns 404', async () => {
    mockApi.get.mockRejectedValue({ statusCode: 404, message: 'No waitlist entry found' })
    render(<WaitlistPortfolioPage />)

    await waitFor(() => {
      expect(screen.getByText('No waitlist entry found for your account.')).toBeInTheDocument()
    })
  })

  it('displays portfolio data when API succeeds', async () => {
    mockApi.get.mockResolvedValue(mockPortfolioData)
    render(<WaitlistPortfolioPage />)

    await waitFor(() => {
      expect(screen.getByText('WZ4K7M')).toBeInTheDocument()
      expect(screen.getByText('150')).toBeInTheDocument()
      expect(screen.getByText('bronze')).toBeInTheDocument()
      expect(screen.getByText('1')).toBeInTheDocument()
    })
  })

  it('shows referral tree with referral data', async () => {
    const withTree = {
      ...mockPortfolioData,
      referralStats: { l1Count: 2, l2Count: 1, l3Count: 0 },
      referralTree: [
        {
          email: 'friend@example.com',
          layer: 1,
          totalPoints: 100,
          joinedAt: new Date().toISOString(),
          children: [
            {
              email: 'fof@example.com',
              layer: 2,
              totalPoints: 15,
              joinedAt: new Date().toISOString(),
              children: [],
            },
          ],
        },
      ],
    }
    mockApi.get.mockResolvedValue(withTree)
    render(<WaitlistPortfolioPage />)

    await waitFor(() => {
      expect(screen.getByText('friend@example.com'.split('@')[0])).toBeInTheDocument()
    })
  })
})
