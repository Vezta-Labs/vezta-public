"use client"

import { useState } from "react"
import { Star, Eye, Settings, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTerminalSidebarStore } from "@/features/terminal/store/use-terminal-sidebar-store"
import { useCryptoPrices } from "@/hooks/use-crypto-prices"
import { QuickSettingsModal } from "@/features/settings/components/quick-settings-modal"

function formatTickerPrice(price: number): string {
  if (price >= 1000) return `$${price.toLocaleString("en-US", { maximumFractionDigits: 0 })}`
  if (price >= 10) return `$${price.toFixed(2)}`
  return `$${price.toFixed(4)}`
}

export function BottomStatusBar() {
  const { panels, openPanel, closePanel } = useTerminalSidebarStore()
  const { tickers } = useCryptoPrices()
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <footer className="h-9 w-full bg-[#080808] border-t border-border hidden lg:flex items-center px-4 shrink-0 z-50">
      {/* Left: Sidebar Panel Toggles */}
      <div className="flex items-center gap-2 mr-4">
        <div className="flex items-center gap-1">
          <button
            onClick={() => panels.watchlist.visible ? closePanel("watchlist") : openPanel("watchlist")}
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold transition-colors",
              panels.watchlist.visible
                ? "bg-primary/15 text-primary"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            <Star className="h-3 w-3" />
            Watchlist
          </button>
          <button
            onClick={() => panels.tracker.visible ? closePanel("tracker") : openPanel("tracker")}
            className={cn(
              "flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-semibold transition-colors",
              panels.tracker.visible
                ? "bg-primary/15 text-primary"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            <Eye className="h-3 w-3" />
            Wallet Tracker
          </button>
        </div>
      </div>

      {/* Center: Ticker Tape — duplicated for seamless infinite loop */}
      <div className="flex-1 overflow-hidden flex items-center">
        <div className="flex items-center gap-4 animate-marquee whitespace-nowrap">
          {[...tickers, ...tickers].map((ticker, i) => (
            <a
              key={`${ticker.symbol}-${i}`}
              href={`https://www.coingecko.com/en/coins/${ticker.coingeckoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:opacity-75 transition-opacity cursor-pointer"
            >
              <span className={cn(
                "text-[11px] font-bold tracking-[0.5px]",
                ticker.isPrimary ? "text-primary" : "text-foreground"
              )}>
                {ticker.symbol}
              </span>
              <span className="text-[11px] font-medium font-mono text-foreground tabular-nums">
                {formatTickerPrice(ticker.price)}
              </span>
              <span className={cn(
                "text-[10px] font-semibold font-mono tabular-nums",
                ticker.change24h >= 0 ? "text-success" : "text-destructive"
              )}>
                {ticker.change24h >= 0 ? "+" : ""}{ticker.change24h.toFixed(2)}%
              </span>
              <span className="text-[#404040] font-bold ml-2">·</span>
            </a>
          ))}
        </div>
      </div>

      {/* Right: Quick Links */}
      <div className="flex items-center gap-1 ml-4">
        <div className="h-5 w-[1px] bg-border mr-1" />
        <button
          onClick={() => setSettingsOpen(true)}
          className="p-1.5 rounded-[4px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Settings & Preferences"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
        <a
          href="https://x.com/vezta_io"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-[4px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Follow us on X"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <a
          href="https://t.me/vezta_io"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-[4px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Join our Telegram"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
          </svg>
        </a>
        <a
          href="https://docs.vezta.io"
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-[4px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Documentation"
        >
          <FileText className="h-3.5 w-3.5" />
        </a>
      </div>

      <QuickSettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
    </footer>
  )
}
