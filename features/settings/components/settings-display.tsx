"use client"

import { useState, useEffect } from "react"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ChevronDown } from "lucide-react"
import { useUpdatePreferences } from "@/lib/api/gen/hooks/userController/useUpdatePreferences"
import { useGetPreferences } from "@/lib/api/gen/hooks/userController/useGetPreferences"
import { toast } from "@/lib/toast"

const timeframeOptions = [
  { value: "6H", label: "6H" },
  { value: "1D", label: "1D" },
  { value: "1W", label: "1W" },
  { value: "1M", label: "1M" },
  { value: "ALL", label: "ALL" },
]

export function SettingsDisplay() {
  const { data: prefs } = useGetPreferences()

  const [currency, setCurrency] = useState<"usd" | "sol">("usd")
  const [chartTimeframe, setChartTimeframe] = useState("1D")
  const [density, setDensity] = useState<"compact" | "comfortable">("compact")
  const [showResolved, setShowResolved] = useState(true)
  const [timeframeOpen, setTimeframeOpen] = useState(false)

  useEffect(() => {
    if (prefs) {
      if (prefs.currencyDisplay) {
        const val = (prefs.currencyDisplay as string).toLowerCase()
        if (val === "usd" || val === "sol") setCurrency(val)
      }
      if (prefs.defaultChartTimeframe) setChartTimeframe(prefs.defaultChartTimeframe as string)
      if (prefs.rowDensity) {
        const d = prefs.rowDensity as string
        if (d === "compact" || d === "comfortable") setDensity(d)
      }
      if (prefs.showResolvedMarkets != null) setShowResolved(prefs.showResolvedMarkets as boolean)
    }
  }, [prefs])

  const { mutate: updatePrefs, isPending } = useUpdatePreferences({
    mutation: {
      onSuccess: () => toast.success("Display preferences saved"),
      onError: () => toast.error("Failed to save preferences"),
    },
  })

  const handleSave = () => {
    updatePrefs({
      data: {
        currencyDisplay: currency,
        defaultChartTimeframe: chartTimeframe,
        rowDensity: density,
        showResolvedMarkets: showResolved,
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-2xl font-bold text-foreground">Display</h2>
        <Button
          className="bg-primary text-primary-foreground font-semibold px-6 hover:bg-primary/90"
          onClick={handleSave}
          disabled={isPending}
        >
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <div className="flex flex-col gap-6 p-7 bg-card border border-border rounded-lg">
        {/* Row 1 */}
        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-2 w-full">
            <span className="text-[13px] font-semibold text-foreground">Currency Display</span>
            <div className="flex gap-2 w-full">
              {(["usd", "sol"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "flex-1 px-4 py-2 rounded-md border font-mono text-[13px] uppercase transition-colors",
                    currency === c
                      ? "bg-primary-tint-20 text-primary border-primary font-bold"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80 font-normal"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full relative">
            <span className="text-[13px] font-semibold text-foreground">Default Chart Timeframe</span>
            <button
              onClick={() => setTimeframeOpen(!timeframeOpen)}
              className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 w-full cursor-pointer hover:bg-secondary/80"
            >
              <span className="text-[13px] font-medium">{chartTimeframe}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {timeframeOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10">
                {timeframeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setChartTimeframe(opt.value); setTimeframeOpen(false) }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 text-[13px] font-medium hover:bg-secondary/80 transition-colors first:rounded-t-md last:rounded-b-md",
                      chartTimeframe === opt.value ? "text-primary" : "text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        {/* Row 2 */}
        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-2 w-full">
            <span className="text-[13px] font-semibold text-foreground">Row Density</span>
            <div className="flex gap-2 w-full">
              {(["compact", "comfortable"] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDensity(d)}
                  className={cn(
                    "flex-1 px-4 py-2 rounded-md border text-[13px] capitalize transition-colors",
                    density === d
                      ? "bg-primary-tint-20 text-primary border-primary font-bold"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80 font-normal"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <span className="text-[13px] font-semibold text-foreground">Show Resolved Markets</span>
            <div className="flex items-center gap-3">
              <Switch checked={showResolved} onCheckedChange={setShowResolved} />
              <span className="text-[13px] text-muted-foreground">
                {showResolved ? "Enabled" : "Disabled"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
