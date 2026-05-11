"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import dynamic from "next/dynamic"
import { usePathname, useRouter } from "next/navigation"
import { Search, Bell, Settings, LogIn, LogOut, Eye, EyeOff, Briefcase, Banknote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NAV_ITEMS } from "@/lib/constants"
import { cn } from "@/lib/utils"
import { useGetNotifications } from "@/lib/api/gen/hooks/notificationsController"
import { SearchOverlay } from "@/features/overlays/components/search-overlay"
import { NotificationDropdown } from "@/features/overlays/components/notification-dropdown"

const DepositModal = dynamic(
  () => import("@/features/overlays/components/deposit-modal").then((m) => m.DepositModal),
  { ssr: false },
)
import { useAuth } from "@/providers/auth-provider"
import { useWallet } from "@solana/wallet-adapter-react"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"
import { useGetPortfolioSummary } from "@/lib/api/gen/hooks/portfolioController"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
import { useGravatarUrl } from "@/hooks/use-gravatar-url"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [depositOpen, setDepositOpen] = useState(false)
const { isAuthenticated, logout, user, hasBetaAccess } = useAuth()
  const { publicKey, disconnect } = useWallet()
  // Gate user-scoped queries on auth + beta access. Without this gate, these
  // fire on every dashboard load (and again on auth invalidation in
  // query-provider.tsx), causing 3-4× duplicate fetches per session start.
  const userQueriesEnabled = isAuthenticated && hasBetaAccess
  const { data: walletsData } = useGetSubWallets({ query: { enabled: userQueriesEnabled } })
  const { data: summary } = useGetPortfolioSummary({ query: { enabled: userQueriesEnabled } })
  const { visible: balanceVisible, toggle: toggleBalance } = useBalanceVisibility()
  const { data: notificationsData } = useGetNotifications(undefined, { query: { enabled: userQueriesEnabled } })
  const unreadCount = notificationsData?.unreadCount ?? 0

  const portfolioValue = summary?.totalValue ?? 0
  const totalCash = (() => {
    const polyBal = parseFloat(walletsData?.polygon?.balance?.usdc ?? '0')
    const solBal = parseFloat(walletsData?.solana?.balance?.usdc ?? '0')
    return polyBal + solBal
  })()

  const displayName = user?.displayName ?? user?.email ?? 'User'
  const gravatarUrl = useGravatarUrl(user?.email)
  const avatarUrl = user?.avatarUrl ?? gravatarUrl
  const userEmail = user?.email

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  return (
    <header className="h-[52px] w-full bg-background border-b border-border flex items-center gap-2 px-2 sm:px-3 shrink-0 z-50">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-1 shrink-0">
        <Image
          src="/cover/1-bg-remove.png"
          alt="Vezta"
          width={80}
          height={24}
          className="h-7 w-16 sm:h-[26px] sm:w-[68px] lg:h-[36px] lg:w-auto object-contain"
          priority
        />
        <span className="text-[8px] sm:text-[9px] font-bold tracking-wider uppercase bg-primary text-primary-foreground px-1 py-0.5 rounded-sm leading-none">Beta</span>
      </Link>

      {/* Nav Tabs — hidden on mobile */}
      <nav className="hidden lg:flex items-center flex-1 min-w-0 overflow-x-auto scrollbar-none">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "px-2 py-1 transition-colors whitespace-nowrap shrink-0",
                isActive
                  ? "text-primary font-medium text-xs"
                  : "text-muted-foreground font-normal text-xs hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Spacer on mobile to push right cluster */}
      <div className="flex-1 lg:hidden" />

      {/* Right Cluster */}
      <div className="flex items-center gap-1 sm:gap-2 lg:gap-3 shrink-0">
        {/* Balance Boxes — hidden on mobile/tablet */}
        {isAuthenticated && (
          <div className="hidden xl:flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => router.push("/portfolio")}
                  className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-secondary border border-border transition-all hover:bg-secondary/80 hover:border-primary/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
                  aria-label="Go to portfolio page"
                >
                  <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold font-mono text-foreground tabular-nums group-hover:text-primary transition-colors">
                    {balanceVisible
                      ? `$${portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : HIDDEN_VALUE}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">Portfolio Value</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => router.push("/portfolio")}
                  className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-secondary border border-border transition-all hover:bg-secondary/80 hover:border-primary/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
                  aria-label="Go to portfolio page"
                >
                  <Banknote className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold font-mono text-foreground tabular-nums group-hover:text-primary transition-colors">
                    {balanceVisible
                      ? `$${totalCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : HIDDEN_VALUE}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">Total Cash</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={toggleBalance}
                >
                  {balanceVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {balanceVisible ? "Hide balances" : "Show balances"}
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Deposit — hidden on small mobile */}
        <Button
          size="sm"
          className="hidden sm:inline-flex h-[30px] rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold text-[11px] px-3 lg:px-4 tracking-[0.5px]"
          onClick={() => {
            if (!isAuthenticated) {
              router.push("/login?redirect=/terminal")
              return
            }
            setDepositOpen(true)
          }}
        >
          Deposit
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="h-5 w-5" />
        </Button>

        <div className="relative hidden sm:block">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-muted-foreground hover:text-foreground relative"
            onClick={() => setNotifOpen((o) => !o)}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
          <NotificationDropdown open={notifOpen} onClose={() => setNotifOpen(false)} />
        </div>

        {isAuthenticated ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative h-9 w-9 rounded-full overflow-hidden border-2 border-transparent hover:border-primary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                <Avatar className="h-full w-full">
                  <AvatarImage src={avatarUrl ?? undefined} alt={displayName} />
                  <AvatarFallback className="bg-secondary text-foreground text-xs font-medium">
                    {displayName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {/* User Info Header */}
              <div className="px-3 py-2">
                <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                {userEmail && (
                  <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
                )}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings" className="flex items-center gap-2 cursor-pointer">
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a 
                  href="https://docs.vezta.io" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Banknote className="h-4 w-4" />
                  Developer API
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
onClick={async () => {
                   await logout()
                   router.push("/login")
                 }}
                className="text-destructive focus:text-destructive cursor-pointer"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Button
            size="sm"
            className="h-9 px-4 rounded-full font-bold text-sm tracking-[0.5px] bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
            onClick={() => router.push("/login")}
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">Login</span>
          </Button>
        )}
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <DepositModal open={depositOpen} onOpenChange={setDepositOpen} />
    </header>
  )
}
