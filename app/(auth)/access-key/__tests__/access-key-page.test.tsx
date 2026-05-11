import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '@/src/mocks/node'
import { http, HttpResponse } from 'msw'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// Mock next/navigation — searchParams mutable per-test via mockSearchParams ref
const mockPush = vi.fn()
let mockSearchParams = new URLSearchParams()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockSearchParams,
}))

// Mock next/image
vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => {
    const { fill, priority, ...rest } = props
    return <img {...rest} />
  },
}))

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, ...props }: { children: React.ReactNode; href: string }) => (
    <a {...props}>{children}</a>
  ),
}))

// Mock fingerprint
vi.mock('@/lib/fingerprint', () => ({
  getDeviceFingerprint: vi.fn().mockResolvedValue('mock-fingerprint'),
}))

// Mock auth provider
const mockUseAuth = vi.fn()
vi.mock('@/providers/auth-provider', () => ({
  useAuth: () => mockUseAuth(),
}))

// Mock auth module
vi.mock('@/lib/api/auth', () => ({
  activateKey: vi.fn().mockResolvedValue({ valid: true, betaAccess: true }),
  getAccessToken: vi.fn().mockReturnValue('mock-token'),
  setAccessToken: vi.fn(),
  setBetaAccess: vi.fn(),
}))

import AccessKeyPage from '../page'
import { activateKey } from '@/lib/api/auth'

describe('AccessKeyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mockSearchParams = new URLSearchParams()
    document.cookie = 'vezta_ref=; path=/; max-age=0'
    // Default: authenticated, no beta access
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      hasBetaAccess: false,
      user: { id: 'test-user', email: 'test@test.com' },
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows loading spinner while auth is loading', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
      hasBetaAccess: false,
      user: null,
    })

    render(<AccessKeyPage />)
    // Component shows a loading spinner (Loader2 from lucide-react with animate-spin)
    expect(document.querySelector('.animate-spin')).toBeTruthy()
  })

  it('renders the access key form when authenticated without beta access', () => {
    render(<AccessKeyPage />)

    expect(screen.getByText('Activate Your Access Key')).toBeInTheDocument()
    expect(screen.getByText('Enter Access Key')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('VEZXXXX')).toBeInTheDocument()
  })

  it('redirects to login when not authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      hasBetaAccess: false,
      user: null,
    })

    render(<AccessKeyPage />)

    expect(mockPush).toHaveBeenCalledWith('/login?redirect=/access-key')
  })

  it('redirects to terminal when already has beta access', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      hasBetaAccess: true,
      user: { id: 'test-user', email: 'test@test.com', betaAccess: true },
    })

    render(<AccessKeyPage />)

    expect(mockPush).toHaveBeenCalledWith('/terminal')
  })

  it('converts input to uppercase and strips non-alphanumeric chars', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<AccessKeyPage />)

    const input = screen.getByPlaceholderText('VEZXXXX')
    await user.type(input, 'abc')

    expect(input).toHaveValue('ABC')
  })

  it('shows "Join the waitlist" link', () => {
    render(<AccessKeyPage />)

    expect(screen.getByText("Don't have a key?")).toBeInTheDocument()
    expect(screen.getByText('Join the waitlist')).toBeInTheDocument()
  })

  describe('referral attribution', () => {
    it('shows referred-by banner when ?ref= is present in URL', () => {
      mockSearchParams = new URLSearchParams('ref=vezta-x7k9')
      render(<AccessKeyPage />)

      expect(screen.getByText('Referred via')).toBeInTheDocument()
      expect(screen.getByText('vezta-x7k9')).toBeInTheDocument()
    })

    it('preserves the original case of referral code from URL', () => {
      mockSearchParams = new URLSearchParams('ref=PREDICT')
      render(<AccessKeyPage />)

      expect(screen.getByText('Referred via')).toBeInTheDocument()
      expect(screen.getByText('PREDICT')).toBeInTheDocument()
    })

    it('falls back to vezta_ref cookie when no URL param', () => {
      document.cookie = 'vezta_ref=friend-code; path=/'
      render(<AccessKeyPage />)

      expect(screen.getByText('Referred via')).toBeInTheDocument()
      expect(screen.getByText('friend-code')).toBeInTheDocument()
    })

    it('prefers URL param over cookie when both are set', () => {
      mockSearchParams = new URLSearchParams('ref=from-url')
      document.cookie = 'vezta_ref=from-cookie; path=/'
      render(<AccessKeyPage />)

      expect(screen.getByText('from-url')).toBeInTheDocument()
      expect(screen.queryByText('from-cookie')).not.toBeInTheDocument()
    })

    it('ignores invalid referral codes', () => {
      mockSearchParams = new URLSearchParams('ref=<script>')
      render(<AccessKeyPage />)

      expect(screen.queryByText('Referred via')).not.toBeInTheDocument()
    })

    it('forwards referralCode to activateKey on submission', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      mockSearchParams = new URLSearchParams('ref=vezta-x7k9')
      render(<AccessKeyPage />)

      const input = screen.getByPlaceholderText('VEZXXXX')
      await user.type(input, 'VEZ1234')

      await waitFor(() => {
        expect(activateKey).toHaveBeenCalledWith(
          expect.objectContaining({
            accessKey: 'VEZ1234',
            referralCode: 'vezta-x7k9',
          })
        )
      })
    })

    it('sends referralCode as null when no attribution present', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      render(<AccessKeyPage />)

      const input = screen.getByPlaceholderText('VEZXXXX')
      await user.type(input, 'VEZ1234')

      await waitFor(() => {
        expect(activateKey).toHaveBeenCalledWith(
          expect.objectContaining({
            accessKey: 'VEZ1234',
            referralCode: null,
          })
        )
      })
    })
  })
})