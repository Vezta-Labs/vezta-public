"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog"
import { Shield, Zap, Target, AlertTriangle, ChevronRight, Wallet } from "lucide-react"
import { cn, shortenAddress } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { useCreateCounterTrade } from "@/lib/api/gen/hooks/counterTradeController/useCreateCounterTrade"
import { useGetCounterTradeConfigs } from "@/lib/api/gen/hooks/counterTradeController/useGetCounterTradeConfigs"
import { useQueryClient } from "@tanstack/react-query"
import { getCounterTradeConfigsQueryKey } from "@/lib/api/gen/hooks/counterTradeController/useGetCounterTradeConfigs"

type Strategy = "mirror" | "inverse"

export function CounterTradeModal({
  open,
  onOpenChange,
  targetWalletAddress = "7RQ8yjeGKNTfUTBZt3vHUPFiqzSygq6rXFNkFoGmuDrQ",
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetWalletAddress?: string
}) {
  const [isEnabled, setIsEnabled] = useState(false)
  const [strategy, setStrategy] = useState<Strategy>("mirror")
  const [multiplier, setMultiplier] = useState([1.0])
  const [delay, setDelay] = useState([0])
  const [maxTradeSize, setMaxTradeSize] = useState("500")
  const [dailyStopLoss, setDailyStopLoss] = useState("2000")
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Politics", "Crypto", "Sports", "Science"])

  const queryClient = useQueryClient()
  const { data: existingConfigs } = useGetCounterTradeConfigs()
  const { mutate: createConfig, isPending } = useCreateCounterTrade()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border p-0 gap-0 overflow-hidden">
        <div className="p-6 border-b border-border bg-secondary/30">
          <DialogHeader className="space-y-1">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-primary" />
              <DialogTitle className="text-lg font-bold uppercase tracking-wider italic">Counter-Trade Config</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground font-medium uppercase tracking-widest leading-relaxed">
              Automatically mirror or inverse trades from a tracked wallet.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
          {/* Wallet Info */}
          <div className="flex items-center justify-between p-4 bg-secondary/50 border border-border rounded-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground">Top Trader #1</span>
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">{shortenAddress("7RQ8yjeGKNTfUTBZt3vHUPFiqzSygq6rXFNkFoGmuDrQ")}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Enable</span>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>
          </div>

          {/* Trade Parameters */}
          <div className="space-y-4">
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Execution Strategy</label>
              <div className="grid grid-cols-2 gap-2">
                {(["mirror", "inverse"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStrategy(s)}
                    className={cn(
                      "h-10 rounded-sm border text-[11px] font-bold uppercase tracking-widest transition-all",
                      strategy === s
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {s === "mirror" ? "Mirror" : "Inverse"} Trade
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Size Multiplier</label>
                <span className="text-[10px] font-bold text-primary uppercase tracking-widest">{multiplier[0]}x</span>
              </div>
              <Slider 
                value={multiplier} 
                onValueChange={setMultiplier} 
                max={5} 
                step={0.1} 
                className="py-2"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Execution Delay</label>
                <span className="text-[10px] font-bold text-primary uppercase tracking-widest">{delay[0]}s</span>
              </div>
              <Slider 
                value={delay} 
                onValueChange={setDelay} 
                max={60} 
                step={1} 
                className="py-2"
              />
            </div>
          </div>

          {/* Risk Controls */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Risk Controls</label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Max Trade Size</span>
                <div className="relative">
                  <Input placeholder="500" value={maxTradeSize} onChange={(e) => setMaxTradeSize(e.target.value)} className="h-9 bg-secondary border-border font-mono text-xs pr-10" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-muted-foreground">USDC</span>
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Daily Stop Loss</span>
                <div className="relative">
                  <Input placeholder="2000" value={dailyStopLoss} onChange={(e) => setDailyStopLoss(e.target.value)} className="h-9 bg-secondary border-border font-mono text-xs pr-10" />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-muted-foreground">USDC</span>
                </div>
              </div>
            </div>
          </div>

          {/* Market Filters */}
          <div className="space-y-3">
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Market Filters</label>
            <div className="flex flex-wrap gap-2">
              {["Politics", "Crypto", "Sports", "Science"].map(cat => (
                <div key={cat} className="px-2 py-1 bg-secondary border border-border rounded-sm text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                  {cat}
                </div>
              ))}
              <button
                className="px-2 py-1 bg-primary/10 border border-primary/30 rounded-sm text-[9px] font-bold uppercase tracking-widest text-primary"
                onClick={() => toast.info("Category filter coming soon")}
              >
                + Add Category
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 bg-secondary/20 border-t border-border space-y-4">
          <div className="flex items-start gap-3 p-3 bg-destructive/5 border border-destructive/20 rounded-sm">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-[10px] text-destructive font-medium leading-relaxed">
              Counter-trading involves high risk. Ensure your risk controls are properly configured before enabling automation.
            </p>
          </div>

          <Button
            className="w-full bg-primary text-primary-foreground font-bold uppercase tracking-widest h-12 gap-2 shadow-[0_0_20px_rgba(212,255,43,0.15)]"
            disabled={isPending}
            onClick={() => {
              createConfig(
                {
                  data: {
                    targetWalletAddress,
                    strategy,
                    sizeMultiplier: multiplier[0],
                    executionDelaySec: delay[0],
                    maxTradeSize: parseFloat(maxTradeSize) || 500,
                    dailyStopLoss: parseFloat(dailyStopLoss) || 2000,
                    categories: selectedCategories,
                    enabled: isEnabled,
                  },
                },
                {
                  onSuccess: () => {
                    queryClient.invalidateQueries({ queryKey: getCounterTradeConfigsQueryKey() })
                    toast.success("Counter-trade configuration saved")
                    onOpenChange(false)
                  },
                  onError: (err) => {
                    toast.error(err.message || "Failed to save configuration")
                  },
                },
              )
            }}
          >
            <Zap className="h-4 w-4 fill-current" />
            Save Configuration
          </Button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground uppercase tracking-widest font-bold">
              <Shield className="h-3.5 w-3.5" />
              ZK Protected
            </div>
            <button
              className="flex items-center gap-1 text-[9px] text-muted-foreground uppercase tracking-widest font-bold hover:text-foreground transition-colors"
              onClick={() => toast.info("Advanced settings coming soon")}
            >
              Advanced Settings
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
