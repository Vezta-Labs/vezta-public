import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NotificationDropdown } from '../notification-dropdown'
import { createQueryWrapper } from '@/test-utils/query-wrapper'

// Mock the generated hook
const mockUseGetNotifications = vi.fn()
const mockUseMarkAllNotificationsRead = vi.fn()
const mockUseMarkNotificationRead = vi.fn()
const mockUseDismissNotification = vi.fn()

vi.mock('@/lib/api/gen/hooks/notificationsController', () => ({
  useGetNotifications: (...args: unknown[]) => mockUseGetNotifications(...args),
  getNotificationsQueryKey: () => ['getNotifications'],
}))
vi.mock('@/lib/api/gen/hooks/notificationsController/useMarkAllNotificationsRead', () => ({
  useMarkAllNotificationsRead: (...args: unknown[]) => mockUseMarkAllNotificationsRead(...args),
}))
vi.mock('@/lib/api/gen/hooks/notificationsController/useMarkNotificationRead', () => ({
  useMarkNotificationRead: (...args: unknown[]) => mockUseMarkNotificationRead(...args),
}))
vi.mock('@/lib/api/gen/hooks/notificationsController/useDismissNotification', () => ({
  useDismissNotification: (...args: unknown[]) => mockUseDismissNotification(...args),
}))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

// Mock timeAgo to return stable values
vi.mock('@/lib/utils', async () => {
  const actual = await vi.importActual<typeof import('@/lib/utils')>('@/lib/utils')
  return {
    ...actual,
    timeAgo: () => '2h ago',
  }
})

const mockNotifications = [
  { id: 'n1', type: 'trade', title: 'Order Filled', message: 'Buy 100 YES at 42¢', read: false, createdAt: '2026-03-07T10:00:00Z', marketId: 'mkt-001' },
  { id: 'n2', type: 'price_alert', title: 'Price Alert', message: 'Target hit 65¢', read: false, createdAt: '2026-03-07T09:00:00Z', marketId: 'mkt-002' },
  { id: 'n3', type: 'market_resolved', title: 'Market Resolved', message: 'You won $560', read: false, createdAt: '2026-03-07T08:00:00Z', marketId: 'mkt-003' },
  { id: 'n4', type: 'copy_trade', title: 'Copy Trade', message: 'CryptoWhale bought YES', read: true, createdAt: '2026-03-07T07:00:00Z', marketId: 'mkt-001' },
  { id: 'n5', type: 'system', title: 'New Markets', message: '12 new markets added', read: true, createdAt: '2026-03-07T06:00:00Z' },
  { id: 'n6', type: 'referral', title: 'Referral Signup', message: 'New user signed up', read: true, createdAt: '2026-03-07T05:00:00Z' },
]

describe('NotificationDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseMarkAllNotificationsRead.mockReturnValue({ mutate: vi.fn() })
    mockUseMarkNotificationRead.mockReturnValue({ mutate: vi.fn() })
    mockUseDismissNotification.mockReturnValue({ mutate: vi.fn() })
    mockUseGetNotifications.mockReturnValue({
      data: {
        notifications: mockNotifications,
        unreadCount: 3,
      },
      isLoading: false,
      error: null,
    })
  })

  function renderDropdown(open = true) {
    const onClose = vi.fn()
    const { wrapper } = createQueryWrapper()
    const result = render(
      <NotificationDropdown open={open} onClose={onClose} />,
      { wrapper },
    )
    return { ...result, onClose }
  }

  // --- Unread count badge ---

  it('displays the unread count badge when > 0', () => {
    renderDropdown()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('hides unread badge when count is 0', () => {
    mockUseGetNotifications.mockReturnValue({
      data: { notifications: mockNotifications.map(n => ({ ...n, read: true })), unreadCount: 0 },
      isLoading: false,
      error: null,
    })
    renderDropdown()
    // No unread count badge should be rendered
    expect(screen.queryByText('0')).not.toBeInTheDocument()
    // Mark-all action is hidden when there are no unread notifications
    expect(screen.queryByText('Mark all read')).not.toBeInTheDocument()
  })

  // --- Renders when open, not when closed ---

  it('renders nothing when open is false', () => {
    renderDropdown(false)
    expect(screen.queryByText('Notifications')).not.toBeInTheDocument()
  })

  it('renders header when open', () => {
    renderDropdown()
    expect(screen.getByText('Notifications')).toBeInTheDocument()
  })

  // --- Notification list ---

  it('renders notification titles and messages', () => {
    renderDropdown()
    expect(screen.getByText('Order Filled')).toBeInTheDocument()
    expect(screen.getByText('Price Alert')).toBeInTheDocument()
    expect(screen.getByText('Market Resolved')).toBeInTheDocument()
    expect(screen.getByText('Buy 100 YES at 42¢')).toBeInTheDocument()
  })

  it('shows unread indicator dot for unread notifications', () => {
    renderDropdown()
    // Unread notifications have a small dot (h-2 w-2 rounded-full bg-primary)
    const container = screen.getByText('Order Filled').closest('[class*="flex gap-3"]')
    expect(container).toBeTruthy()
    // The unread dot is a sibling div after the title
    const dot = container?.querySelector('.bg-primary.rounded-full')
    expect(dot).toBeTruthy()
  })

  // --- Filter tabs ---

  it('renders all four filter tabs', () => {
    renderDropdown()
    expect(screen.getByText('All')).toBeInTheDocument()
    expect(screen.getByText('Trades')).toBeInTheDocument()
    expect(screen.getByText('Alerts')).toBeInTheDocument()
    expect(screen.getByText('System')).toBeInTheDocument()
  })

  it('filters to Trades tab showing only trade and copy_trade types', async () => {
    renderDropdown()
    const user = userEvent.setup()

    await user.click(screen.getByText('Trades'))

    // Trade and copy_trade notifications should be visible
    expect(screen.getByText('Order Filled')).toBeInTheDocument()
    expect(screen.getByText('Copy Trade')).toBeInTheDocument()
    // Non-trade notifications should be hidden
    expect(screen.queryByText('Price Alert')).not.toBeInTheDocument()
    expect(screen.queryByText('New Markets')).not.toBeInTheDocument()
    expect(screen.queryByText('Referral Signup')).not.toBeInTheDocument()
  })

  it('filters to Alerts tab showing price_alert and market_resolved types', async () => {
    renderDropdown()
    const user = userEvent.setup()

    await user.click(screen.getByText('Alerts'))

    expect(screen.getByText('Price Alert')).toBeInTheDocument()
    expect(screen.getByText('Market Resolved')).toBeInTheDocument()
    expect(screen.queryByText('Order Filled')).not.toBeInTheDocument()
    expect(screen.queryByText('New Markets')).not.toBeInTheDocument()
  })

  it('filters to System tab showing system and referral types', async () => {
    renderDropdown()
    const user = userEvent.setup()

    await user.click(screen.getByText('System'))

    expect(screen.getByText('New Markets')).toBeInTheDocument()
    expect(screen.getByText('Referral Signup')).toBeInTheDocument()
    expect(screen.queryByText('Order Filled')).not.toBeInTheDocument()
    expect(screen.queryByText('Price Alert')).not.toBeInTheDocument()
  })

  it('shows all notifications when All tab is clicked', async () => {
    renderDropdown()
    const user = userEvent.setup()

    // Switch to Trades then back to All
    await user.click(screen.getByText('Trades'))
    await user.click(screen.getByText('All'))

    expect(screen.getByText('Order Filled')).toBeInTheDocument()
    expect(screen.getByText('Price Alert')).toBeInTheDocument()
    expect(screen.getByText('New Markets')).toBeInTheDocument()
  })

  // --- Empty state ---

  it('shows empty state when no notifications match filter', async () => {
    mockUseGetNotifications.mockReturnValue({
      data: { notifications: [], unreadCount: 0 },
      isLoading: false,
      error: null,
    })
    renderDropdown()
    expect(screen.getByText('No notifications yet')).toBeInTheDocument()
  })

  // --- Notification type icon/color mapping ---

  it('renders the correct icon background for different notification types', () => {
    renderDropdown()
    // trade notification has blue background
    const tradeNotif = screen.getByText('Order Filled').closest('[class*="flex gap-3"]')
    const tradeIcon = tradeNotif?.querySelector('[class*="bg-blue-500/10"]')
    expect(tradeIcon).toBeTruthy()

    // market_resolved notification has green background
    const resolvedNotif = screen.getByText('Market Resolved').closest('[class*="flex gap-3"]')
    const resolvedIcon = resolvedNotif?.querySelector('[class*="bg-success/10"]')
    expect(resolvedIcon).toBeTruthy()

    // price_alert notification has primary background
    const alertNotif = screen.getByText('Price Alert').closest('[class*="flex gap-3"]')
    const alertIcon = alertNotif?.querySelector('[class*="bg-primary/10"]')
    expect(alertIcon).toBeTruthy()
  })

  // --- Footer ---

  it('shows footer buttons', () => {
    renderDropdown()
    expect(screen.getByText('View all notifications')).toBeInTheDocument()
    expect(screen.getByText('Settings')).toBeInTheDocument()
  })

  // --- Close handler ---

  it('calls onClose when backdrop is clicked', async () => {
    const { onClose } = renderDropdown()
    const user = userEvent.setup()

    // The backdrop is the first child div with fixed inset-0
    const backdrop = document.querySelector('.fixed.inset-0')
    expect(backdrop).toBeTruthy()
    await user.click(backdrop!)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  // --- Limits display to 10 ---

  it('displays at most 10 notifications', () => {
    const manyNotifs = Array.from({ length: 15 }, (_, i) => ({
      id: `n${i}`,
      type: 'trade' as const,
      title: `Notification ${i}`,
      message: `Message ${i}`,
      read: false,
      createdAt: '2026-03-07T10:00:00Z',
      marketId: `mkt-${i}`,
    }))
    mockUseGetNotifications.mockReturnValue({
      data: { notifications: manyNotifs, unreadCount: 15 },
      isLoading: false,
      error: null,
    })
    renderDropdown()

    // Only first 10 should render
    expect(screen.getByText('Notification 0')).toBeInTheDocument()
    expect(screen.getByText('Notification 9')).toBeInTheDocument()
    expect(screen.queryByText('Notification 10')).not.toBeInTheDocument()
  })
})
