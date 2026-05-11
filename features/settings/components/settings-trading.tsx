"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { ChevronDown, Pencil, ShieldAlert } from "lucide-react"
import { useUpdatePreferences } from "@/lib/api/gen/hooks/userController/useUpdatePreferences"
import { useGetPreferences } from "@/lib/api/gen/hooks/userController/useGetPreferences"
import { toast } from "@/lib/toast"

const orderTypeOptions = [
  { value: "market", label: "Market" },
  { value: "limit", label: "Limit" },
]

const sourceOptions = [
  { value: "best", label: "Best Price (auto-route)" },
  { value: "polymarket", label: "Polymarket" },
  { value: "kalshi", label: "Kalshi" },
]

export function SettingsTrading() {
  const { data: prefs } = useGetPreferences()

  const [tradeSize, setTradeSize] = useState("$25")
  const [slippage, setSlippage] = useState("0.5")
  const [priorityFee, setPriorityFee] = useState("medium")
  const [mevProtection, setMevProtection] = useState("on")
  const [orderType, setOrderType] = useState("market")
  const [preferredSource, setPreferredSource] = useState("best")
  const [rpcEndpoint, setRpcEndpoint] = useState("")
  const [orderTypeOpen, setOrderTypeOpen] = useState(false)
  const [sourceOpen, setSourceOpen] = useState(false)

  useEffect(() => {
    if (prefs) {
      if (prefs.defaultOrderSize != null) setTradeSize(`$${prefs.defaultOrderSize}`)
      if (prefs.slippageTolerance != null) setSlippage(String(prefs.slippageTolerance))
      if (prefs.priorityFee) setPriorityFee(prefs.priorityFee)
      if (prefs.mevProtection) setMevProtection(prefs.mevProtection)
      if (prefs.defaultOrderType) setOrderType(prefs.defaultOrderType)
      if (prefs.preferredSource) setPreferredSource(prefs.preferredSource)
      if (prefs.rpcEndpoint) setRpcEndpoint(prefs.rpcEndpoint)
    }
  }, [prefs])

  const tradePresets = ["$10", "$25", "$50", "$100"]

  const { mutate: updatePrefs, isPending } = useUpdatePreferences({
    mutation: {
      onSuccess: () => toast.success("Trading preferences saved"),
      onError: () => toast.error("Failed to save preferences"),
    },
  })

  const handleSave = () => {
    updatePrefs({
      data: {
        defaultOrderSize: parseFloat(tradeSize.replace("$", "")),
        slippageTolerance: parseFloat(slippage),
        defaultOrderType: orderType,
        preferredSource: preferredSource,
        priorityFee,
        mevProtection,
        rpcEndpoint: rpcEndpoint || undefined,
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-2xl font-bold text-foreground">Trading Preferences</h2>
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
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold text-foreground">Default Trade Size Presets</span>
              <span className="text-xs text-muted-foreground">Customize your quick-fill amounts</span>
            </div>
            <div className="flex gap-2">
              {tradePresets.map((preset) => (
                <button
                  key={preset}
                  onClick={() => setTradeSize(preset)}
                  className={cn(
                    "px-4 py-2 rounded-md border text-[13px] font-medium transition-colors",
                    tradeSize === preset
                      ? "bg-primary-tint-20 text-primary border-primary"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80"
                  )}
                >
                  {preset}
                </button>
              ))}
              <button className="px-2.5 py-2 rounded-md border border-border text-foreground hover:bg-secondary/80 transition-colors flex items-center justify-center">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full">
            <span className="text-[13px] font-semibold text-foreground h-9 flex items-end pb-1">Default Slippage Tolerance</span>
            <div className="flex gap-2">
              {["0.5", "1.0", "2.0"].map((val) => (
                <button
                  key={val}
                  onClick={() => setSlippage(val)}
                  className={cn(
                    "px-4 py-2 rounded-md border text-[13px] font-medium transition-colors",
                    slippage === val
                      ? "bg-primary-tint-20 text-primary border-primary"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80"
                  )}
                >
                  {val}%
                </button>
              ))}
              <div className="flex items-center bg-secondary border border-border rounded-md px-3.5 py-2 gap-1 w-24">
                <Input
                  className="h-full border-none p-0 text-[13px] font-medium focus-visible:ring-0 w-full text-right bg-transparent"
                  placeholder="Custom"
                  value={!["0.5", "1.0", "2.0"].includes(slippage) ? slippage : ""}
                  onChange={(e) => setSlippage(e.target.value)}
                />
                <span className="text-[13px] font-medium">%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        {/* Row 2 */}
        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-2 w-full relative">
            <span className="text-[13px] font-semibold text-foreground">Default Order Type</span>
            <button
              onClick={() => setOrderTypeOpen(!orderTypeOpen)}
              className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 w-full cursor-pointer hover:bg-secondary/80"
            >
              <span className="text-[13px] font-medium">
                {orderTypeOptions.find((o) => o.value === orderType)?.label ?? "Market"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {orderTypeOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10">
                {orderTypeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setOrderType(opt.value); setOrderTypeOpen(false) }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 text-[13px] font-medium hover:bg-secondary/80 transition-colors first:rounded-t-md last:rounded-b-md",
                      orderType === opt.value ? "text-primary" : "text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 w-full">
            <span className="text-[13px] font-semibold text-foreground">Priority Fee Preset</span>
            <div className="flex gap-2">
              {["low", "medium", "high"].map((fee) => (
                <button
                  key={fee}
                  onClick={() => setPriorityFee(fee)}
                  className={cn(
                    "px-4 py-2 rounded-md border text-[13px] font-medium capitalize transition-colors flex-1",
                    priorityFee === fee
                      ? "bg-primary-tint-20 text-primary border-primary"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80"
                  )}
                >
                  {fee}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="h-[1px] w-full bg-border" />

        {/* Row 3 */}
        <div className="grid grid-cols-2 gap-6 w-full">
          <div className="flex flex-col gap-2 w-full">
            <span className="text-[13px] font-semibold text-foreground">MEV Protection</span>
            <div className="flex gap-2">
              {["off", "on", "strict"].map((val) => (
                <button
                  key={val}
                  onClick={() => setMevProtection(val)}
                  className={cn(
                    "px-4 py-2 rounded-md border text-[13px] font-medium capitalize transition-colors flex-1 flex items-center justify-center gap-1.5",
                    mevProtection === val
                      ? "bg-primary-tint-20 text-primary border-primary"
                      : "bg-secondary border-border text-foreground hover:bg-secondary/80"
                  )}
                >
                  {val === "strict" && <ShieldAlert className="h-3.5 w-3.5" />}
                  {val}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full relative">
            <span className="text-[13px] font-semibold text-foreground">Preferred Source</span>
            <button
              onClick={() => setSourceOpen(!sourceOpen)}
              className="flex items-center justify-between bg-secondary border border-border rounded-md px-3.5 h-10 w-full cursor-pointer hover:bg-secondary/80"
            >
              <span className="text-[13px] font-medium">
                {sourceOptions.find((o) => o.value === preferredSource)?.label ?? "Best Price (auto-route)"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {sourceOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg z-10">
                {sourceOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => { setPreferredSource(opt.value); setSourceOpen(false) }}
                    className={cn(
                      "w-full text-left px-3.5 py-2.5 text-[13px] font-medium hover:bg-secondary/80 transition-colors first:rounded-t-md last:rounded-b-md",
                      preferredSource === opt.value ? "text-primary" : "text-foreground"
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

        {/* Row 4 */}
        <div className="flex flex-col gap-2 w-full">
          <span className="text-[13px] font-semibold text-foreground">RPC Endpoint</span>
          <Input
            value={rpcEndpoint}
            onChange={(e) => setRpcEndpoint(e.target.value)}
            placeholder="https://api.mainnet-beta.solana.com"
            className="bg-secondary border-border h-10 px-3.5 max-w-[500px]"
          />
        </div>
      </div>
    </div>
  )
}
