"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Image from "next/image"
import { ChevronDown, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { VENUE_CONFIG, type Venue } from "@/lib/lifi/constants"

const VENUES: { id: Venue; label: string; logo: string; logoBg: string }[] = [
  {
    id: "polymarket",
    label: VENUE_CONFIG.polymarket.label,
    logo: VENUE_CONFIG.polymarket.logo,
    logoBg: VENUE_CONFIG.polymarket.logoBg,
  },
  {
    id: "kalshi",
    label: VENUE_CONFIG.kalshi.label,
    logo: "/kalshi/Kalshi_idTPyBVKS1_0.svg",
    logoBg: VENUE_CONFIG.kalshi.logoBg,
  },
]

interface VenueStepProps {
  venue: Venue
  setVenue: (v: Venue) => void
  balance: string
  walletsLoading: boolean
  onContinue: () => void
  onClose: () => void
}

export function VenueStep({
  venue,
  setVenue,
  balance,
  walletsLoading,
  onContinue,
  onClose,
}: VenueStepProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const selectedVenue = VENUES.find((v) => v.id === venue)!

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-5 pb-4">
        <div>
          <h2 className="text-lg font-bold font-display">Deposit Funds</h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-[300px]">
            Add funds safely to the wallet you choose.
          </p>
          <p className="text-[10px] text-primary/70 font-medium uppercase tracking-wider mt-2">
            Network gas fees apply to sub-wallet initialization
          </p>
        </div>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-md bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors shrink-0 ml-3 mt-0.5"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="h-px bg-border" />

      <div className="px-6 py-5 space-y-4">
        {/* Venue Dropdown */}
        <motion.div
          layout
          transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
          className="rounded-lg border border-border bg-secondary overflow-hidden"
        >
          {/* Selected venue trigger */}
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="h-9 w-9 rounded-md flex items-center justify-center shrink-0 overflow-hidden"
                style={{ backgroundColor: selectedVenue.logoBg }}
              >
                <Image
                  src={selectedVenue.logo}
                  alt={selectedVenue.label}
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <span className="text-sm font-semibold text-foreground">
                To <span className="font-bold">{selectedVenue.label}</span>
              </span>
            </div>
            <motion.div
              animate={{ rotate: dropdownOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </motion.div>
          </button>

          {/* Expandable options */}
          <AnimatePresence initial={false}>
            {dropdownOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="border-t border-border">
                  {VENUES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setVenue(v.id)
                        setDropdownOpen(false)
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors",
                        venue === v.id && "bg-muted/30"
                      )}
                    >
                      <div
                        className="h-8 w-8 rounded-md flex items-center justify-center shrink-0 overflow-hidden"
                        style={{ backgroundColor: v.logoBg }}
                      >
                        <Image src={v.logo} alt={v.label} width={26} height={26} className="object-contain" />
                      </div>
                      <span className="text-sm font-medium text-foreground">{v.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Current Balance */}
        <div className="flex items-center justify-between px-1">
          <span className="text-sm text-muted-foreground">Current Balance</span>
          {walletsLoading ? (
            <Skeleton className="h-4 w-20" />
          ) : (
            <span className="text-sm font-bold font-mono text-foreground">${balance}</span>
          )}
        </div>
      </div>

      {/* Continue button */}
      <div className="px-6 pb-6">
        <button
          onClick={onContinue}
          className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center hover:bg-primary/90 transition-colors"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
