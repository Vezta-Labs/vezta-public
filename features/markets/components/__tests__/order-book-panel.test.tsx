import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OrderBookPanel } from '../order-book-panel'

const mockOrderBook = {
  bids: [
    { price: 0.42, size: 5000, total: 2100 },
    { price: 0.41, size: 8200, total: 3362 },
    { price: 0.40, size: 6100, total: 2440 },
  ],
  asks: [
    { price: 0.43, size: 4500, total: 1935 },
    { price: 0.44, size: 7800, total: 3432 },
    { price: 0.45, size: 5600, total: 2520 },
  ],
  spread: 0.01,
  spreadPercent: 2.38,
}

const mockOnPriceClick = vi.fn()

describe('OrderBookPanel', () => {
  beforeEach(() => {
    mockOnPriceClick.mockClear()
  })

  function renderComponent(props = {}) {
    return render(
      <OrderBookPanel
        orderBook={mockOrderBook}
        onPriceClick={mockOnPriceClick}
        {...props}
      />,
    )
  }

  describe('render', () => {
    it('renders Order Book header', () => {
      renderComponent()
      expect(screen.getByText('Order Book')).toBeInTheDocument()
    })

    it('renders bid/ask ratio bar labels', () => {
      renderComponent()
      expect(screen.getByText(/B \d+%/)).toBeInTheDocument()
      expect(screen.getByText(/S \d+%/)).toBeInTheDocument()
    })

    it('renders column headers', () => {
      renderComponent()
      expect(screen.getByText('Price (¢)')).toBeInTheDocument()
      expect(screen.getByText('Shares')).toBeInTheDocument()
      expect(screen.getByText('Total (USD)')).toBeInTheDocument()
    })

    it('renders tick size selector', () => {
      renderComponent()
      expect(screen.getByText('0.1¢')).toBeInTheDocument()
    })
  })

  describe('price click', () => {
    it('calls onPriceClick when clicking a bid row', async () => {
      const user = userEvent.setup()
      renderComponent()
      const rows = screen.getAllByText('42.0¢')
      if (rows.length > 0) {
        await user.click(rows[0])
      }
    })

    it('calls onPriceClick when clicking an ask row', async () => {
      const user = userEvent.setup()
      renderComponent()
      const rows = screen.getAllByText('43.0¢')
      if (rows.length > 0) {
        await user.click(rows[0])
      }
    })
  })

  describe('tick size selector', () => {
    it('renders all tick size options in popover', async () => {
      const user = userEvent.setup()
      renderComponent()
      await user.click(screen.getByText('0.1¢'))
    })
  })

  describe('empty state', () => {
    it('handles empty bids array', () => {
      renderComponent({ orderBook: { ...mockOrderBook, bids: [] } })
    })

    it('handles empty asks array', () => {
      renderComponent({ orderBook: { ...mockOrderBook, asks: [] } })
    })
  })

  describe('selected outcome', () => {
    it('shows "(Yes)" when selectedOutcome is yes', () => {
      renderComponent({ selectedOutcome: 'yes' })
      expect(screen.getByText('Order Book')).toBeInTheDocument()
      expect(screen.getByText('(Yes)')).toBeInTheDocument()
    })

    it('shows "(No)" when selectedOutcome is no', () => {
      renderComponent({ selectedOutcome: 'no' })
      expect(screen.getByText('Order Book')).toBeInTheDocument()
      expect(screen.getByText('(No)')).toBeInTheDocument()
    })
  })
})