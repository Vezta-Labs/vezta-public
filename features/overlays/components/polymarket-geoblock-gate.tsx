"use client"

import { useState } from "react"
import { Globe, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

const DISMISS_KEY = "polymarket-geoblock-dismissed"
const POLYMARKET_GEOBLOCK_DOCS =
  "https://docs.polymarket.com/developers/CLOB/geoblock"

export function hasDismissedPolymarketGeoblock(): boolean {
  if (typeof window === "undefined") return false
  return window.localStorage.getItem(DISMISS_KEY) === "1"
}

interface PolymarketGeoblockGateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Specific rejection message from the backend, if available */
  reason?: string
}

export function PolymarketGeoblockGate({
  open,
  onOpenChange,
  reason,
}: PolymarketGeoblockGateProps) {
  const [doNotShowAgain, setDoNotShowAgain] = useState(false)

  function handleClose() {
    if (doNotShowAgain && typeof window !== "undefined") {
      window.localStorage.setItem(DISMISS_KEY, "1")
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(next) : handleClose())}>
      <DialogContent className="sm:max-w-[420px] bg-card border-border p-0 gap-0 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border bg-secondary/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center shrink-0">
              <Globe className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <DialogHeader className="space-y-0.5">
                <DialogTitle className="text-sm font-bold uppercase tracking-wider italic">
                  Polymarket Unavailable in Your Region
                </DialogTitle>
                <DialogDescription className="text-[11px] text-muted-foreground font-medium uppercase tracking-widest">
                  Geographic restriction
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>
          <p className="text-xs text-muted-foreground font-display leading-relaxed">
            Polymarket&apos;s CLOB blocks trading from certain regions to comply with
            local regulations. This check happens at the exchange level — not on Vezta.
            {reason ? (
              <>
                {" "}
                <span className="text-foreground font-medium">{reason}</span>
              </>
            ) : null}
          </p>
        </div>

        {/* What you can still do */}
        <div className="px-6 pt-4 pb-2 space-y-2">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[1px] font-mono">
            What you can still do
          </p>
          <ul className="text-xs text-muted-foreground font-display space-y-1.5 list-none">
            <li className="flex items-start gap-2">
              <span className="text-success mt-px">&#10003;</span>
              <span>Browse and research all Polymarket markets</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-success mt-px">&#10003;</span>
              <span>
                Trade on <span className="text-foreground font-medium">Kalshi via DFlow</span>{" "}
                (if eligible in your region)
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-success mt-px">&#10003;</span>
              <span>View orderbooks, activity, top traders, and insider signals</span>
            </li>
          </ul>
        </div>

        {/* Learn more */}
        <div className="px-6 pb-4 pt-2">
          <a
            href={POLYMARKET_GEOBLOCK_DOCS}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-[11px] text-muted-foreground hover:text-foreground font-display transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            <span>View Polymarket&apos;s restricted region list</span>
          </a>
        </div>

        {/* Actions + do-not-show-again */}
        <div className="px-6 pb-4 space-y-3">
          <label className="flex items-center gap-2 cursor-pointer select-none group">
            <input
              type="checkbox"
              checked={doNotShowAgain}
              onChange={(e) => setDoNotShowAgain(e.target.checked)}
              className="h-3.5 w-3.5 accent-primary border border-border rounded-sm cursor-pointer"
            />
            <span className="text-[11px] text-muted-foreground group-hover:text-foreground font-display transition-colors">
              Don&apos;t show this again
            </span>
          </label>
          <Button
            onClick={handleClose}
            className="w-full h-11 bg-secondary text-foreground font-bold uppercase tracking-widest text-xs hover:bg-secondary/80"
          >
            Got It
          </Button>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-secondary/10 border-t border-border flex items-center justify-center gap-2">
          <Globe className="h-3 w-3 text-muted-foreground" />
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
            Polymarket Compliance — Regional Restrictions Apply
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
