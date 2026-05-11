import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PriceAlertModal } from '../price-alert-modal'

const { mockToastSuccess } = vi.hoisted(() => ({
  mockToastSuccess: vi.fn(),
}))

vi.mock('@/lib/toast', () => ({
  toast: {
    success: mockToastSuccess,
  },
}))

describe('PriceAlertModal', () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function renderModal(overrides: Partial<typeof defaultProps> = {}) {
    return render(<PriceAlertModal {...defaultProps} {...overrides} />)
  }

  // --- Basic rendering ---

  it('renders the dialog title', () => {
    renderModal()
    // Both the dialog title and the submit button contain "Create Price Alert"
    const elements = screen.getAllByText('Create Price Alert')
    expect(elements.length).toBeGreaterThanOrEqual(1)
  })

  it('renders market description', () => {
    renderModal()
    expect(screen.getByText(/Will Trump win the 2028 Presidential Election/i)).toBeInTheDocument()
  })

  it('renders nothing when not open', () => {
    renderModal({ open: false })
    expect(screen.queryByText('Create Price Alert')).not.toBeInTheDocument()
  })

  // --- Direction selection (above/below) ---

  it('renders above and below direction buttons', () => {
    renderModal()
    expect(screen.getByText('Price Goes above')).toBeInTheDocument()
    expect(screen.getByText('Price Goes below')).toBeInTheDocument()
  })

  it('defaults to "above" direction', () => {
    renderModal()
    const aboveBtn = screen.getByText('Price Goes above')
    expect(aboveBtn.className).toContain('bg-primary')
  })

  it('switches direction on click', async () => {
    renderModal()
    const user = userEvent.setup()

    await user.click(screen.getByText('Price Goes below'))
    expect(screen.getByText('Price Goes below').className).toContain('bg-primary')
    expect(screen.getByText('Price Goes above').className).not.toContain('bg-primary')
  })

  // --- Price input ---

  it('renders price input with placeholder', () => {
    renderModal()
    expect(screen.getByPlaceholderText('0.00')).toBeInTheDocument()
  })

  it('shows current price label', () => {
    renderModal()
    expect(screen.getByText('Current: 42.0¢')).toBeInTheDocument()
  })

  it('submit button is disabled when price is empty', () => {
    renderModal()
    const createBtn = screen.getByRole('button', { name: /Create Price Alert/i })
    expect(createBtn).toBeDisabled()
  })

  it('submit button is enabled when price is entered', async () => {
    renderModal()
    const user = userEvent.setup()

    // Use preset button instead of typing (faster, avoids number input quirks)
    await user.click(screen.getByText('50¢'))
    const createBtn = screen.getByRole('button', { name: /Create Price Alert/i })
    expect(createBtn).not.toBeDisabled()
  })

  // --- Preset buttons ---

  it('renders all 5 preset buttons (10¢, 25¢, 50¢, 75¢, 90¢)', () => {
    renderModal()
    expect(screen.getByText('10¢')).toBeInTheDocument()
    expect(screen.getByText('25¢')).toBeInTheDocument()
    expect(screen.getByText('50¢')).toBeInTheDocument()
    expect(screen.getByText('75¢')).toBeInTheDocument()
    expect(screen.getByText('90¢')).toBeInTheDocument()
  })

  it('clicking a preset fills the price input', async () => {
    renderModal()
    const user = userEvent.setup()

    await user.click(screen.getByText('50¢'))
    expect(screen.getByDisplayValue('50')).toBeInTheDocument()
  })

  it('clicking different presets updates price', async () => {
    renderModal()
    const user = userEvent.setup()

    await user.click(screen.getByText('75¢'))
    expect(screen.getByDisplayValue('75')).toBeInTheDocument()

    await user.click(screen.getByText('10¢'))
    expect(screen.getByDisplayValue('10')).toBeInTheDocument()
  })

  // --- Channel toggles ---

  it('renders In-App, Push, and Email channel toggles', () => {
    renderModal()
    expect(screen.getByText('In-App')).toBeInTheDocument()
    expect(screen.getByText('Push')).toBeInTheDocument()
    expect(screen.getByText('Email')).toBeInTheDocument()
  })

  it('In-App and Push are enabled by default, Email is off', () => {
    renderModal()
    const inAppBtn = screen.getByText('In-App').closest('button')!
    const pushBtn = screen.getByText('Push').closest('button')!
    const emailBtn = screen.getByText('Email').closest('button')!

    expect(inAppBtn.className).toContain('border-primary')
    expect(pushBtn.className).toContain('border-primary')
    expect(emailBtn.className).not.toContain('border-primary')
  })

  it('toggles Email channel on click', async () => {
    renderModal()
    const user = userEvent.setup()

    const emailBtn = screen.getByText('Email').closest('button')!
    await user.click(emailBtn)
    expect(emailBtn.className).toContain('border-primary')
  })

  it('toggles In-App channel off on click', async () => {
    renderModal()
    const user = userEvent.setup()

    const inAppBtn = screen.getByText('In-App').closest('button')!
    await user.click(inAppBtn)
    expect(inAppBtn.className).not.toContain('border-primary')
  })

  // --- Create flow ---

  it('creates a new alert and shows success toast', async () => {
    renderModal()
    const user = userEvent.setup()

    await user.type(screen.getByPlaceholderText('0.00'), '65')
    await user.click(screen.getByRole('button', { name: /Create Price Alert/i }))

    expect(mockToastSuccess).toHaveBeenCalledWith('Alert created')
  })

  it('clears price input after creating alert', async () => {
    renderModal()
    const user = userEvent.setup()

    await user.type(screen.getByPlaceholderText('0.00'), '65')
    await user.click(screen.getByRole('button', { name: /Create Price Alert/i }))

    expect(screen.getByPlaceholderText('0.00')).toHaveValue(null)
  })

  it('adds new alert to active alerts list', async () => {
    renderModal()
    const user = userEvent.setup()

    // Initial alert exists
    expect(screen.getByText('Active Alerts (1)')).toBeInTheDocument()
    expect(screen.getByText('Price Above 50.0¢')).toBeInTheDocument()

    // Create a new alert
    await user.click(screen.getByText('Price Goes below'))
    await user.type(screen.getByPlaceholderText('0.00'), '30')
    await user.click(screen.getByRole('button', { name: /Create Price Alert/i }))

    expect(screen.getByText('Active Alerts (2)')).toBeInTheDocument()
    expect(screen.getByText('Price Below 30¢')).toBeInTheDocument()
  })

  // --- Active alerts list ---

  it('renders initial alert in the active alerts list', () => {
    renderModal()
    expect(screen.getByText('Active Alerts (1)')).toBeInTheDocument()
    expect(screen.getByText('Price Above 50.0¢')).toBeInTheDocument()
  })

  // --- Delete flow ---

  it('deletes an alert and shows toast', async () => {
    renderModal()
    const user = userEvent.setup()

    // Find the delete button (Trash2 icon) in the alert row
    const alertRow = screen.getByText('Price Above 50.0¢').closest('div[class*="flex items-center justify-between"]')!
    const deleteBtn = alertRow.querySelector('button:last-child')!
    await user.click(deleteBtn)

    expect(mockToastSuccess).toHaveBeenCalledWith('Alert deleted')
    expect(screen.queryByText('Price Above 50.0¢')).not.toBeInTheDocument()
    // Active alerts section should be gone since no alerts remain
    expect(screen.queryByText(/Active Alerts/)).not.toBeInTheDocument()
  })

  // --- Edit flow ---

  it('loads alert data into form when edit is clicked', async () => {
    renderModal()
    const user = userEvent.setup()

    // Find the edit button (Pencil icon) in the alert row
    const alertRow = screen.getByText('Price Above 50.0¢').closest('div[class*="flex items-center justify-between"]')!
    const editBtn = alertRow.querySelector('button:first-child')!
    await user.click(editBtn)

    // Price input should be filled with alert price
    expect(screen.getByDisplayValue('50.0')).toBeInTheDocument()
    // Submit button should say "Update"
    expect(screen.getByRole('button', { name: /Update Price Alert/i })).toBeInTheDocument()
  })

  it('updates an existing alert and shows toast', async () => {
    renderModal()
    const user = userEvent.setup()

    // Click edit
    const alertRow = screen.getByText('Price Above 50.0¢').closest('div[class*="flex items-center justify-between"]')!
    const editBtn = alertRow.querySelector('button:first-child')!
    await user.click(editBtn)

    // Change price
    const input = screen.getByDisplayValue('50.0')
    await user.clear(input)
    await user.type(input, '75')

    await user.click(screen.getByRole('button', { name: /Update Price Alert/i }))

    expect(mockToastSuccess).toHaveBeenCalledWith('Alert updated')
    expect(screen.getByText('Price Above 75¢')).toBeInTheDocument()
  })

  // --- Expiry ---

  it('renders alert expiry dropdown with options', () => {
    renderModal()
    expect(screen.getByText('Alert Expiry')).toBeInTheDocument()
    const select = screen.getByRole('combobox')
    expect(select).toBeInTheDocument()
  })
})
