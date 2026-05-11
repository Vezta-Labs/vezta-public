"use client"

import { useState } from "react"
import {
  Eye,
  EyeOff,
  Star,
  Flag,
  Users,
  Rss,
  Share2,
  Search,
  Copy,
  Bot,
  User,
  X,
  BadgeCheck,
} from "lucide-react"
import { XIcon } from "@/components/icons/x-icon"
import { shortenAddress } from "@/lib/utils"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/toast"
import type { TrackedWallet } from "@/lib/types/wallet-tracker"
import { useGetTrackedWalletDetail } from "@/lib/api/gen/hooks/trackerController/useGetTrackedWalletDetail"

const PERIODS = ["1d", "7d", "30d", "Max"] as const
type Period = (typeof PERIODS)[number]

interface WalletTrackerTopBarProps {
  wallet: TrackedWallet
  onClose: () => void
  activePeriod?: Period
  onPeriodChange?: (period: Period) => void
}

export function WalletTrackerTopBar({
  wallet,
  onClose,
  activePeriod: controlledPeriod,
  onPeriodChange,
}: WalletTrackerTopBarProps) {
  const { data: detail } = useGetTrackedWalletDetail(wallet.address)
  const [internalPeriod, setInternalPeriod] = useState<Period>("Max")
  const [hidden, setHidden] = useState(false)
  const [favorited, setFavorited] = useState(false)
  const [flagged, setFlagged] = useState(false)
  const activePeriod = controlledPeriod ?? internalPeriod

  const avatarUrl = detail?.avatarUrl ? String(detail.avatarUrl) : null
  const twitterUrl = detail?.socialLinks?.twitter ? String(detail.socialLinks.twitter) : null
  const hasVerifiedBadge = detail?.verifiedBadge ?? false

  const handlePeriodChange = (period: Period) => {
    setInternalPeriod(period)
    onPeriodChange?.(period)
  }

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(wallet.address)
    toast.success("Address copied")
  }

  const handleToggleHidden = () => {
    setHidden((v) => !v)
    toast(hidden ? "Wallet visible" : "Wallet hidden")
  }

  const handleToggleFavorite = () => {
    setFavorited((v) => !v)
    toast(favorited ? "Removed from favorites" : "Added to favorites")
  }

  const handleToggleFlag = () => {
    setFlagged((v) => !v)
    toast(flagged ? "Flag removed" : "Wallet flagged")
  }

  const handleShare = () => {
    navigator.clipboard.writeText(`${window.location.origin}/trackers?wallet=${wallet.address}`)
    toast.success("Share link copied")
  }

  return (
    <div className="flex items-center gap-3 h-[52px] px-5 border-b border-border shrink-0">
      {/* Avatar */}
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
      ) : (
        <div className="w-7 h-7 rounded-full bg-gradient-to-b from-[#2A2A2A] to-[#1A1A1A] flex items-center justify-center shrink-0">
          <User className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      )}

      {/* Social icons */}
      {/* {twitterUrl ? (
        <a href={twitterUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors">
          <XIcon className="h-4 w-4" />
        </a>
      ) : (
        <XIcon className="h-4 w-4 text-muted-foreground" />
      )}
      <Bot className="h-4 w-4 text-muted-foreground" /> */}

      {/* Name */}
      <span className="text-[15px] font-semibold font-display">{wallet.displayName}</span>
      {hasVerifiedBadge && <BadgeCheck className="h-4 w-4 text-primary shrink-0" />}

      {/* Address */}
      <span className="text-xs text-muted-foreground font-mono hidden xl:inline">
        {shortenAddress(wallet.address)}
      </span>
      <button
        onClick={handleCopyAddress}
        className="text-muted-foreground hover:text-foreground transition-colors hidden xl:inline-flex"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Action icons */}
      {/* <div className="flex items-center gap-4">
        <button
          onClick={handleToggleHidden}
          className={cn(
            "transition-colors",
            hidden ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
          title="Hide"
        >
          {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
        <button
          onClick={handleToggleFavorite}
          className={cn(
            "transition-colors",
            favorited
              ? "text-yellow-400 fill-yellow-400"
              : "text-muted-foreground hover:text-foreground"
          )}
          title="Favorite"
        >
          <Star className={cn("h-4 w-4", favorited && "fill-yellow-400")} />
        </button>
        <button
          onClick={handleToggleFlag}
          className={cn(
            "transition-colors",
            flagged
              ? "text-destructive fill-destructive"
              : "text-muted-foreground hover:text-foreground"
          )}
          title="Flag"
        >
          <Flag className={cn("h-4 w-4", flagged && "fill-destructive")} />
        </button>
        <button
          onClick={() => toast("Similar wallets — coming soon")}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="Similar"
        >
          <Users className="h-4 w-4" />
        </button>
        <button
          onClick={() => toast("Feed view — coming soon")}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="Feed"
        >
          <Rss className="h-4 w-4" />
        </button>
        <button
          onClick={handleShare}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="Share"
        >
          <Share2 className="h-4 w-4" />
        </button>
        <button
          onClick={() => toast("Search within wallet — coming soon")}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title="Search"
        >
          <Search className="h-4 w-4" />
        </button>
      </div> */}

      {/* Separator */}
      {/* <div className="w-px h-5 bg-border" /> */}

      {/* Period pills */}
      <div className="flex items-center gap-1">
        {PERIODS.map((period) => (
          <button
            key={period}
            onClick={() => handlePeriodChange(period)}
            className={cn(
              "px-2.5 py-1 rounded text-xs transition-colors",
              activePeriod === period
                ? "bg-primary/20 text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {period}
          </button>
        ))}
      </div>

      {/* Separator */}
      <div className="w-px h-5 bg-border" />

      {/* Close */}
      <button
        onClick={onClose}
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        <X className="h-[18px] w-[18px]" />
      </button>
    </div>
  )
}
