import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SidebarTrackerAddWalletModal } from "./sidebar-tracker-add-wallet-modal"
import { createQueryWrapper } from "@/test-utils/query-wrapper"

const VALID_EVM = "0x1234567890abcdef1234567890abcdef12345678"
const VALID_SOLANA = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"
const INVALID = "not-an-address"

describe("SidebarTrackerAddWalletModal", () => {
  it("shows error for an invalid address and disables submit", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
      { wrapper: createQueryWrapper().wrapper },
    )

    const submit = screen.getByRole("button", { name: /add wallet/i })
    expect(submit).toBeDisabled()

    const input = screen.getByPlaceholderText(/Solana or EVM address/i)
    await user.type(input, INVALID)

    expect(
      await screen.findByText(/Not a valid Solana .* or EVM .* address/i),
    ).toBeInTheDocument()
    expect(submit).toBeDisabled()
  })

  it("accepts a valid EVM address and detects the chain", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
      { wrapper: createQueryWrapper().wrapper },
    )

    const input = screen.getByPlaceholderText(/Solana or EVM address/i)
    await user.type(input, VALID_EVM)

    expect(await screen.findByText(/Detected as/i)).toBeInTheDocument()
    expect(screen.getByText("EVM")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /add wallet/i })).toBeEnabled()
  })

  it("accepts a valid Solana address and detects the chain", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
      { wrapper: createQueryWrapper().wrapper },
    )

    const input = screen.getByPlaceholderText(/Solana or EVM address/i)
    await user.type(input, VALID_SOLANA)

    expect(await screen.findByText(/Detected as/i)).toBeInTheDocument()
    expect(screen.getByText("Solana")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /add wallet/i })).toBeEnabled()
  })

  it("toggles the selected color tag pill when clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
      { wrapper: createQueryWrapper().wrapper },
    )

    const whaleTag = screen.getByRole("button", { name: /whale/i })
    expect(whaleTag).not.toHaveClass("ring-blue-500")

    await user.click(whaleTag)
    expect(whaleTag.className).toMatch(/ring-blue-500/)

    // clicking again deselects
    await user.click(whaleTag)
    expect(whaleTag.className).not.toMatch(/ring-blue-500/)
  })

  it("resets state when the modal closes and reopens", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
      { wrapper: createQueryWrapper().wrapper },
    )

    const input = screen.getByPlaceholderText(/Solana or EVM address/i)
    await user.type(input, VALID_EVM)

    rerender(
      <SidebarTrackerAddWalletModal open={false} onOpenChange={onOpenChange} />,
    )
    rerender(
      <SidebarTrackerAddWalletModal open={true} onOpenChange={onOpenChange} />,
    )

    expect(
      screen.getByPlaceholderText(/Solana or EVM address/i),
    ).toHaveValue("")
  })
})
