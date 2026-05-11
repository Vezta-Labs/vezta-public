import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryWrapper } from '@/test-utils/query-wrapper'

// html-to-image requires real canvas which jsdom can't support — mock it.
vi.mock('html-to-image', () => ({
  toBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
}))

// next/font/local isn't usable in vitest — stub it out.
vi.mock('next/font/local', () => ({
  default: () => ({ variable: '--font-mock', className: 'font-mock' }),
}))

const mockPayload = {
  variant: 'TRADER' as const,
  data: { totalPnl: 1234.56, pnlPercent: 0.4, winRate: 0.6, tradeCount: 42 },
  tier: 'STRONG' as const,
  tierCopy: { clean: 'Strong call', meme: 'WAGMI' },
  tierAccentColor: '#D4FF2B',
  isOtherSubject: false,
  callerHandle: 'tester',
  referralCode: 'ABC123',
}

vi.mock('@/lib/api/gen/hooks/shareCardController/useGetShareCardData', () => ({
  useGetShareCardData: () => ({
    data: mockPayload,
    isLoading: false,
    error: null,
  }),
}))

// Stub the auth provider.
vi.mock('@/providers/auth-provider', () => ({
  useAuth: () => ({ user: { id: 'u1', walletAddress: '0xabc' } }),
}))

import { PnlCardModalV2 } from '../pnl-card-modal.v2'

describe('PnlCardModalV2', () => {
  beforeEach(() => {
    if (!globalThis.URL.createObjectURL) {
      globalThis.URL.createObjectURL = vi.fn(() => 'blob:test')
    }
    if (!globalThis.URL.revokeObjectURL) {
      globalThis.URL.revokeObjectURL = vi.fn()
    }
    vi.spyOn(window, 'open').mockImplementation(() => null)
  })

  it('renders Image/Video tabs when open', async () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: '7D', subjectAddress: '0xabc' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    // "Image" tab button — use getAllByText since "Upload image" also matches
    const images = screen.getAllByText(/Image/i)
    expect(images.length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Video/i)).toBeInTheDocument()
  })

  it('does not render content when closed', () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open={false}
        onOpenChange={() => {}}
        initial={{ type: 'POSITION', positionId: 'pos-1' }}
      />,
      { wrapper },
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders timeframe pills with MAX active by default', async () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: 'ALL' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    const maxBtn = screen.getByText('MAX')
    expect(maxBtn).toBeInTheDocument()
    // Active pill has dark text (bg-white in dark mode → text-[#0A0A0A])
    expect(maxBtn.className).toContain('text-[#0A0A0A]')
  })

  it('renders template thumbnails (upload tile is hidden until backend support)', async () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: '7D' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    expect(screen.queryByText(/Upload image/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Upload video/i)).not.toBeInTheDocument()
  })

  it('renders Download and Share buttons', async () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: '7D' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /Download/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Share$/i })).toBeInTheDocument()
  })

  it('does not render variant chevron arrows', async () => {
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: '7D' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    expect(screen.queryByRole('button', { name: /Previous variant/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Next variant/i })).not.toBeInTheDocument()
  })

  it('switches timeframe when a pill is clicked', async () => {
    const user = userEvent.setup()
    const { wrapper } = createQueryWrapper()
    render(
      <PnlCardModalV2
        open
        onOpenChange={() => {}}
        initial={{ type: 'TRADER', timeframe: '7D' }}
      />,
      { wrapper },
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    // 7D should be active initially
    const d7Btn = screen.getByText('7D')
    expect(d7Btn.className).toContain('text-[#0A0A0A]')

    // Click 1D — should become active
    await user.click(screen.getByText('1D'))
    // After click, 1D should be active
    const d1Btn = screen.getByText('1D')
    expect(d1Btn.className).toContain('text-[#0A0A0A]')
  })
})
