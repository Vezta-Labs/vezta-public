"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { TRADE_SIZES } from "@/lib/constants"
import { Navbar } from "@/components/layout/navbar"
import { BottomStatusBar } from "@/components/layout/bottom-status-bar"

const LITE_FEATURES = [
  "Market Orders",
  "Limit Orders",
  "Portfolio Tracking",
  "Watchlist",
  "Basic Analytics",
  "Market Browsing",
]

const PRO_BASE_FEATURES = [
  "Market Orders",
  "Limit Orders",
  "Portfolio Tracking",
  "Watchlist",
  "Basic Analytics",
  "Market Browsing",
]

const PRO_EXCLUSIVE_FEATURES = [
  "Copy Trading",
  "Wallet Tracker",
  "Lightning Markets",
  "Smart Money Board",
  "Advanced Charts",
  "API Access",
]

const SOURCES = [
  { id: "best", label: "Best Price (Auto-route)" },
  { id: "polymarket", label: "Polymarket" },
  { id: "kalshi", label: "Kalshi" },
] as const

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [selectedMode, setSelectedMode] = useState<"lite" | "pro" | null>(null)
  const [tradeSize, setTradeSize] = useState(25)
  const [currency, setCurrency] = useState<"usd" | "sol">("usd")
  const [source, setSource] = useState<string>("best")

  function handleStartTrading() {
    router.push("/terminal")
  }

  // Step 1 — Choose Experience
  if (step === 1) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />

        <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12">
          <div className="flex flex-col items-center gap-3 mb-12">
            <span className="text-sm text-muted-foreground font-medium font-display">
              Step 1 of 2
            </span>
            <h1 className="text-[32px] font-bold text-foreground font-display">
              Choose Your Experience
            </h1>
            <p className="text-base text-muted-foreground font-display">
              Select the trading tier that fits your style
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-stretch px-4 lg:px-0">
            {/* Lite Card */}
            <button
              onClick={() => { setSelectedMode("lite"); setStep(2) }}
              className={cn(
                "w-full lg:w-[480px] bg-card rounded-lg p-6 lg:p-8 text-left flex flex-col gap-6 border transition-colors",
                selectedMode === "lite" ? "border-success" : "border-border hover:border-muted-foreground/30"
              )}
            >
              <div className="flex flex-col gap-2">
                <h3 className="text-2xl font-bold font-display">Lite</h3>
                <p className="text-sm text-muted-foreground font-display">
                  Simple &amp; Intuitive
                </p>
              </div>

              <div className="flex-1 flex flex-col gap-4">
                {LITE_FEATURES.map((f) => (
                  <div key={f} className="flex items-center gap-3">
                    <Check className="h-[18px] w-[18px] text-success shrink-0" />
                    <span className="text-sm text-foreground font-display">{f}</span>
                  </div>
                ))}
              </div>

              <div
                className={cn(
                  "w-full h-12 rounded-md flex items-center justify-center border transition-colors",
                  selectedMode === "lite"
                    ? "border-success bg-success/10"
                    : "border-success"
                )}
              >
                <span className="text-[15px] font-semibold text-success font-display">
                  Start with Lite
                </span>
              </div>
            </button>

            {/* Pro Card */}
            <button
              onClick={() => { setSelectedMode("pro"); setStep(2) }}
              className={cn(
                "w-full lg:w-[680px] rounded-lg p-6 lg:p-8 text-left flex flex-col gap-6 border transition-colors",
                selectedMode === "pro"
                  ? "border-primary bg-[#111111]"
                  : "border-primary/30 bg-card hover:border-primary/60",
                "bg-gradient-to-b from-[#D4FF2B08] to-[#111111]"
              )}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-bold font-display">Pro</h3>
                  <span className="bg-primary text-black text-[11px] font-bold px-2.5 py-1 rounded font-display">
                    PRO
                  </span>
                </div>
                <p className="text-sm text-muted-foreground font-display">
                  Full Terminal Power
                </p>
              </div>

              <div className="flex-1 grid grid-cols-2 gap-x-8 gap-y-3">
                {/* Left column — base features */}
                <div className="flex flex-col gap-3">
                  {PRO_BASE_FEATURES.map((f) => (
                    <div key={f} className="flex items-center gap-3">
                      <Check className="h-[18px] w-[18px] text-primary shrink-0" />
                      <span className="text-sm text-foreground font-display">{f}</span>
                    </div>
                  ))}
                </div>
                {/* Right column — pro-exclusive features */}
                <div className="flex flex-col gap-3">
                  {PRO_EXCLUSIVE_FEATURES.map((f) => (
                    <div key={f} className="flex items-center gap-3">
                      <Check className="h-[18px] w-[18px] text-primary shrink-0" />
                      <span className="text-sm text-primary font-semibold font-display">{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full h-12 rounded-md flex items-center justify-center bg-primary">
                <span className="text-[15px] font-semibold text-black font-display">
                  Go Pro
                </span>
              </div>
            </button>
          </div>
        </main>

        <BottomStatusBar />
      </div>
    )
  }

  // Step 2 — Set Up Trading
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10">
        <div className="w-full max-w-[600px] px-4 lg:px-0 flex flex-col gap-6">
          {/* Header */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm text-muted-foreground font-display">
              Step 2 of 2
            </span>
            <h1 className="text-[32px] font-bold text-foreground font-display">
              Set Up Trading
            </h1>
            <p className="text-base text-muted-foreground font-display">
              Configure your default trading preferences
            </p>
          </div>

          {/* Trade Size Card */}
          <div className="bg-card border border-border p-6 flex flex-col gap-4">
            <span className="text-sm font-semibold text-foreground font-display">
              Default Trade Size
            </span>
            <div className="flex gap-3">
              {TRADE_SIZES.map((size) => (
                <button
                  key={size}
                  onClick={() => setTradeSize(size)}
                  className={cn(
                    "flex-1 h-10 rounded flex items-center justify-center text-sm font-mono font-medium transition-colors",
                    tradeSize === size
                      ? "bg-primary text-black"
                      : "bg-secondary border border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  ${size}
                </button>
              ))}
            </div>
          </div>

          {/* Currency Card */}
          <div className="bg-card border border-border p-6 flex flex-col gap-4">
            <span className="text-sm font-semibold text-foreground font-display">
              Currency Display
            </span>
            <div className="flex gap-3">
              {(["usd", "sol"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "flex-1 h-10 rounded flex items-center justify-center text-sm font-mono font-semibold uppercase transition-colors",
                    currency === c
                      ? "bg-primary text-black"
                      : "bg-secondary border border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Source Card */}
          <div className="bg-card border border-border p-6 flex flex-col gap-4">
            <span className="text-sm font-semibold text-foreground font-display">
              Preferred Source
            </span>
            <div className="flex flex-col gap-2.5">
              {SOURCES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSource(s.id)}
                  className={cn(
                    "w-full h-11 flex items-center gap-2.5 px-4 rounded transition-colors border",
                    source === s.id
                      ? "bg-primary/10 border-primary"
                      : "bg-secondary border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div
                    className={cn(
                      "h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0",
                      source === s.id
                        ? "border-primary"
                        : "border-muted-foreground/40"
                    )}
                  >
                    {source === s.id && (
                      <div className="h-2 w-2 rounded-full bg-primary" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-sm font-display",
                      source === s.id
                        ? "text-foreground font-medium"
                        : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Fund Section */}
          <div className="bg-card border border-border flex items-center gap-4 px-6 py-5">
            <Wallet className="h-6 w-6 text-primary shrink-0" />
            <div className="flex-1 flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground font-display">
                Fund Your Account
              </span>
              <span className="text-[13px] text-muted-foreground font-display">
                Deposit SOL to start trading on prediction markets.
                <span className="block mt-1 text-[11px] opacity-70">
                  Note: A small gas fee applies when creating your trading sub-wallet.
                </span>
              </span>
            </div>
            <button className="bg-primary text-black text-[13px] font-semibold h-9 px-5 rounded hover:bg-primary/90 transition-colors font-display shrink-0">
              Deposit
            </button>
          </div>

          {/* Start Trading Button */}
          <button
            onClick={handleStartTrading}
            className="w-full h-[52px] bg-primary text-black text-base font-bold rounded flex items-center justify-center hover:bg-primary/90 transition-colors font-display"
          >
            Start Trading
          </button>
        </div>
      </main>

      <BottomStatusBar />
    </div>
  )
}
