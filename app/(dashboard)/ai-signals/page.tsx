"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { useFeatureTracking } from "@/hooks/use-feature-tracking"
import { useAuth } from "@/providers/auth-provider"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { MarketImage } from "@/components/ui/market-image"
import { motion, AnimatePresence } from "framer-motion"
import {
  Brain,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  Zap,
  Target,
  Activity,
  Info,
  Loader2,
} from "lucide-react"
import { cn, formatUsd, formatPercent } from "@/lib/utils"
import { useInfiniteAiPredictions } from "@/features/markets/hooks/use-infinite-ai-predictions"
import { useGetAiModelStats } from "@/lib/api/gen/hooks/aiPredictionsController"
import type { GetAiPredictionsQueryParamsSourceEnumKey } from "@/lib/api/gen/models/GetAiPredictions"
import type { AiPrediction, AiSignal } from "@/lib/types/ai-prediction"
import { Sparkline } from "@/features/markets/components/sparkline"
import { Button } from "@/components/ui/button"
import { SourceToggle, SOURCE_OPTIONS_ALL } from "@/components/source-toggle"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"

/* ------------------------------------------------------------------ */
/*  Signal helpers                                                     */
/* ------------------------------------------------------------------ */

const SIGNAL_CONFIG: Record<
  AiSignal,
  { label: string; className: string }
> = {
  strong_buy: {
    label: "STRONG BUY",
    className:
      "bg-success/20 text-success border border-success/40",
  },
  buy: {
    label: "BUY",
    className: "bg-success/10 text-success border border-transparent",
  },
  hold: {
    label: "HOLD",
    className:
      "bg-yellow-500/10 text-yellow-500 border border-transparent",
  },
  sell: {
    label: "SELL",
    className:
      "bg-destructive/10 text-destructive border border-transparent",
  },
  strong_sell: {
    label: "STRONG SELL",
    className:
      "bg-destructive/20 text-destructive border border-destructive/40",
  },
}

const CONFIDENCE_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  high: {
    label: "High",
    className: "bg-success/10 text-success",
  },
  medium: {
    label: "Medium",
    className: "bg-yellow-500/10 text-yellow-500",
  },
  low: {
    label: "Low",
    className: "bg-muted text-muted-foreground",
  },
}

const SIGNAL_FILTERS: { value: AiSignal | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "strong_buy", label: "Strong Buy" },
  { value: "buy", label: "Buy" },
  { value: "hold", label: "Hold" },
  { value: "sell", label: "Sell" },
  { value: "strong_sell", label: "Strong Sell" },
]

/* ------------------------------------------------------------------ */
/*  Source badge (same pattern as event-table-row.tsx)                  */
/* ------------------------------------------------------------------ */

function SourceBadge({ source }: { source: "polymarket" | "kalshi" | "dflow" }) {
  if (source === "polymarket") {
    return (
      <div className="w-[18px] h-[18px] rounded-[4px] overflow-hidden flex items-center justify-center">
        <Image
          src="/polymarket/logos/icon-blue.svg"
          alt="Polymarket"
          width={18}
          height={18}
          className="object-cover"
        />
      </div>
    )
  }
  return (
    <div className="w-[18px] h-[18px] rounded-[4px] bg-[#1a1a1a] border border-border/50 flex items-center justify-center">
      <Image
        src="/kalshi/Kalshi_idXAaM9M7o_4.svg"
        alt="Kalshi"
        width={11}
        height={8}
        className="object-contain"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Stat card                                                          */
/* ------------------------------------------------------------------ */

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  valueClassName,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  valueClassName?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 rounded-lg border border-border bg-card p-4 flex flex-col gap-1"
    >
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium tracking-wide uppercase font-display">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="flex items-end gap-2">
        <span
          className={cn(
            "text-2xl font-bold font-mono tracking-tight",
            valueClassName ?? "text-foreground"
          )}
        >
          {value}
        </span>
        {sub && (
          <span className="text-xs text-muted-foreground font-mono mb-0.5">
            {sub}
          </span>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Column header with info tooltip                                    */
/* ------------------------------------------------------------------ */

const COLUMN_TOOLTIPS: Record<string, string> = {
  "AI Pred": "The AI model's predicted probability for the YES outcome of this market.",
  Confidence: "How confident the model is in its prediction — High, Medium, or Low.",
  Alpha: "The edge between the AI prediction and the current market price. Positive alpha means the model thinks the market is underpriced.",
  Signal: "Trading signal based on alpha: Strong Buy (≥10%), Buy (≥3%), Hold (-3%–3%), Sell (≤-3%), Strong Sell (≤-10%).",
}

function ColumnHeader({ label, align = "right" }: { label: string; align?: "left" | "right" | "center" }) {
  const tooltip = COLUMN_TOOLTIPS[label]
  return (
    <div className={cn("flex items-center gap-1", align === "right" && "justify-end", align === "center" && "justify-center")}>
      <span>{label}</span>
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="h-3 w-3 text-muted-foreground/50 hover:text-muted-foreground cursor-help shrink-0" />
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[240px]">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Prediction row                                                     */
/* ------------------------------------------------------------------ */

function PredictionRow({
  prediction,
  index,
}: {
  prediction: AiPrediction
  index: number
}) {
  const router = useRouter()
  const [expanded, setExpanded] = useState(false)

  const signal = SIGNAL_CONFIG[prediction.signal]
  const confidence = CONFIDENCE_CONFIG[prediction.confidence]
  const alphaDelta = prediction.aiPrediction - prediction.currentPrice
  const isAlphaPositive = alphaDelta >= 0

  return (
    <>
      <motion.tr
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ delay: index * 0.025, duration: 0.2 }}
        onClick={() => setExpanded(!expanded)}
        className="h-[60px] border-b border-border/40 bg-background hover:bg-secondary/60 transition-colors cursor-pointer group"
      >
        {/* Market */}
        <td className="w-[300px] px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <MarketImage
                src={prediction.imageUrl}
                size={36}
                fallback={
                  <div className="h-full w-full flex items-center justify-center text-muted-foreground/40">
                    <Brain className="h-4 w-4" />
                  </div>
                }
              />
              <div className="absolute -bottom-1 -right-1">
                <SourceBadge source={prediction.source} />
              </div>
            </div>
            <div className="min-w-0 flex-1 flex items-center gap-2">
              <span className="text-[13px] font-medium text-foreground leading-tight line-clamp-2">
                {prediction.title}
              </span>
              <ChevronRight
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform duration-200",
                  expanded && "rotate-90"
                )}
              />
            </div>
          </div>
        </td>

        {/* Current Price */}
        <td className="w-[100px] px-4 text-right">
          <span className="text-[14px] font-semibold text-foreground font-mono">
            {(prediction.currentPrice * 100).toFixed(1)}&#162;
          </span>
        </td>

        {/* AI Prediction */}
        <td className="w-[100px] px-4 text-right">
          <span
            className={cn(
              "text-[14px] font-bold font-mono",
              prediction.aiPrediction > prediction.currentPrice
                ? "text-success"
                : prediction.aiPrediction < prediction.currentPrice
                  ? "text-destructive"
                  : "text-foreground"
            )}
          >
            {(prediction.aiPrediction * 100).toFixed(1)}&#162;
          </span>
        </td>

        {/* Confidence */}
        <td className="hidden md:table-cell w-[100px] px-4 text-center">
          <span
            className={cn(
              "inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded font-display",
              confidence.className
            )}
          >
            {confidence.label}
          </span>
        </td>

        {/* Alpha */}
        <td className="hidden md:table-cell w-[90px] px-4 text-right">
          <span
            className={cn(
              "text-[14px] font-bold font-mono",
              isAlphaPositive ? "text-success" : "text-destructive"
            )}
          >
            {isAlphaPositive ? "+" : ""}
            {prediction.alpha.toFixed(1)}%
          </span>
        </td>

        {/* Signal */}
        <td className="w-[120px] px-4 text-center">
          <span
            className={cn(
              "inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded font-display whitespace-nowrap",
              signal.className
            )}
          >
            {signal.label}
          </span>
        </td>

        {/* Volume 24h */}
        <td className="hidden lg:table-cell w-[100px] px-4 text-right">
          <span className="text-[13px] font-medium text-foreground font-mono">
            {formatUsd(prediction.volume24h)}
          </span>
        </td>

        {/* Chart */}
        <td className="hidden lg:table-cell w-[160px] px-4">
          <div className="flex justify-center h-10 items-center">
            <Sparkline
              data={prediction.sparklineData}
              width={130}
              height={28}
            />
          </div>
        </td>

        {/* Action */}
        <td className="w-[120px] px-4 text-right">
          <Button
            size="sm"
            className="bg-primary text-black hover:bg-primary/90 font-bold text-[12px] h-7 px-3 rounded-md gap-1 tracking-[0.5px] shrink-0 font-display"
            onClick={(e) => {
              e.stopPropagation()
              router.push(`/market/${prediction.slug}`)
            }}
          >
            <Zap className="h-3 w-3 fill-current" />
            Trade
          </Button>
        </td>
      </motion.tr>

      {/* Expandable reasoning row */}
      <AnimatePresence>
        {expanded && (
          <motion.tr
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <td colSpan={9} className="px-4 pb-3 pt-1">
              <div className="ml-[52px] flex items-start gap-2 rounded-md bg-card border border-border p-3">
                <Brain className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-primary font-display">
                    AI Reasoning
                  </span>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mt-0.5">
                    {prediction.reasoning}
                  </p>
                </div>
              </div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function AiPredictionsPage() {
  const { isAuthenticated } = useAuth()
  useFeatureTracking("ai_signals_view", isAuthenticated)
  const [activeFilter, setActiveFilter] = useState<AiSignal | "all">("all")
  const [sourceFilter, setSourceFilter] = useState("All")
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false)

  const signalParam = activeFilter === "all" ? undefined : activeFilter
  const sourceParam =
    sourceFilter !== "All"
      ? (sourceFilter.toLowerCase() as GetAiPredictionsQueryParamsSourceEnumKey)
      : undefined
  const {
    data: predictionsData,
    isLoading: predictionsLoading,
    isPlaceholderData,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteAiPredictions({
    signal: signalParam as "strong_buy" | "buy" | "hold" | "sell" | "strong_sell" | undefined,
    source: sourceParam,
  })
  // Show loading whenever a fresh request hasn't returned for the current
  // filter (initial load OR tab switch — `keepPreviousData` keeps the old
  // rows visible until the new query resolves, so we rely on isPlaceholderData
  // to detect the transition).
  const showLoading = predictionsLoading || isPlaceholderData
  const { data: statsData } = useGetAiModelStats()
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const target = sentinelRef.current
    if (!target) return
    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0]
        if (!first?.isIntersecting) return
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { rootMargin: "240px 0px", threshold: 0 },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, predictionsData?.pages.length])

  const stats = useMemo(() => ({
    overallAccuracy: statsData?.overallAccuracy ?? 0,
    signalsToday: statsData?.signalsToday ?? 0,
    avgAlpha: statsData?.avgAlpha ?? 0,
    winRate: statsData?.winRate ?? 0,
    totalPredictions: statsData?.totalPredictions ?? 0,
    profitablePredictions: statsData?.profitablePredictions ?? 0,
  }), [statsData])

  const filteredPredictions = useMemo(() => {
    const items = predictionsData?.pages.flatMap((page) => page.predictions) ?? []
    return items.map((p): AiPrediction => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category as AiPrediction["category"],
      source: p.source as "polymarket" | "kalshi",
      imageUrl: p.imageUrl ?? "",
      currentPrice: p.currentPrice,
      aiPrediction: p.aiPrediction,
      confidence: p.confidence as "high" | "medium" | "low",
      alpha: p.alpha,
      signal: p.signal as AiSignal,
      accuracy7d: p.accuracy7d,
      volume24h: p.volume24h,
      change24h: p.change24h,
      closesAt: p.closesAt,
      sparklineData: p.sparklineData,
      reasoning: p.reasoning,
    }))
  }, [predictionsData])

  const isRefreshing = predictionsLoading

  const handleRefresh = () => {
    refetch()
  }

  return (
    <div className="w-full min-w-0 p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* ---- Page header ---- */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Brain className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold font-display">
                AI Predictions
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-primary/15 text-primary px-2 py-0.5 rounded font-display">
                Beta
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Model-driven prediction signals across all markets
            </p>
          </div>
        </div>

        {/* Source toggle — All / Polymarket / Kalshi */}
        <SourceToggle
          value={sourceFilter}
          onChange={setSourceFilter}
          options={SOURCE_OPTIONS_ALL}
        />

        {/* <div className="flex items-center gap-2"> */}
          {/* Model selector */}
          {/* <div className="relative">
            <button
              onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
              className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-secondary transition-colors font-display"
            >
              <Activity className="h-3.5 w-3.5 text-primary" />
              Vezta AI v2.1
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200",
                  modelDropdownOpen && "rotate-180"
                )}
              />
            </button>
            <AnimatePresence>
              {modelDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-1 z-50 w-48 rounded-md border border-border bg-card shadow-xl overflow-hidden"
                >
                  {["Vezta AI v2.1", "Vezta AI v1.8", "Community"].map(
                    (model) => (
                      <button
                        key={model}
                        onClick={() => setModelDropdownOpen(false)}
                        className={cn(
                          "w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors font-display",
                          model === "Vezta AI v2.1"
                            ? "text-primary"
                            : "text-foreground"
                        )}
                      >
                        {model}
                        {model === "Vezta AI v2.1" && (
                          <span className="ml-2 text-[10px] text-muted-foreground">
                            (active)
                          </span>
                        )}
                      </button>
                    )
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div> */}

          {/* Refresh button */}
          {/* <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center justify-center h-8 w-8 rounded-md border border-border bg-card hover:bg-secondary transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={cn(
                "h-4 w-4 text-muted-foreground",
                isRefreshing && "animate-spin"
              )}
            />
          </button> */}
        {/* </div> */}
      </div>

      {/* ---- Stats row ---- */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          icon={Target}
          label="Model Accuracy"
          value={`${stats.overallAccuracy}%`}
          sub={`${stats.totalPredictions.toLocaleString()} predictions`}
        />
        <StatCard
          icon={Zap}
          label="Signals Today"
          value={String(stats.signalsToday)}
          sub="+5 new"
          valueClassName="text-foreground"
        />
        <StatCard
          icon={TrendingUp}
          label="Avg Alpha"
          value={`+${stats.avgAlpha}%`}
          valueClassName="text-success"
        />
        <StatCard
          icon={Activity}
          label="Win Rate"
          value={`${stats.winRate}%`}
          sub={`${stats.profitablePredictions} / ${stats.totalPredictions.toLocaleString()}`}
        />
      </div>

      {/* ---- Signal filter pills ---- */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
        {SIGNAL_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.value
          return (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-colors font-display",
                isActive
                  ? "bg-primary text-black"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-border"
              )}
            >
              {filter.value !== "all" && (
                <span
                  className={cn(
                    "inline-block w-1.5 h-1.5 rounded-full mr-1.5",
                    filter.value === "strong_buy" && "bg-success",
                    filter.value === "buy" && "bg-success/60",
                    filter.value === "hold" && "bg-yellow-500",
                    filter.value === "sell" && "bg-destructive/60",
                    filter.value === "strong_sell" && "bg-destructive"
                  )}
                />
              )}
              {filter.label}
            </button>
          )
        })}
        <span className="ml-2 text-xs text-muted-foreground font-mono">
          {showLoading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading…
            </span>
          ) : (
            <>
              {filteredPredictions.length} signal
              {filteredPredictions.length !== 1 ? "s" : ""}
            </>
          )}
        </span>
      </div>

      {/* ---- Main table ---- */}
      <TooltipProvider>
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="h-10 border-b border-border bg-secondary/50">
                <th className="w-[300px] px-4 text-left text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  Market
                </th>
                <th className="w-[100px] px-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  Price
                </th>
                <th className="w-[100px] px-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  <ColumnHeader label="AI Pred" align="right" />
                </th>
                <th className="hidden md:table-cell w-[100px] px-4 text-center text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  <ColumnHeader label="Confidence" align="center" />
                </th>
                <th className="hidden md:table-cell w-[90px] px-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  <ColumnHeader label="Alpha" align="right" />
                </th>
                <th className="w-[120px] px-4 text-center text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  <ColumnHeader label="Signal" align="center" />
                </th>
                <th className="hidden lg:table-cell w-[100px] px-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  Vol 24h
                </th>
                <th className="hidden lg:table-cell w-[160px] px-4 text-center text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  Chart
                </th>
                <th className="w-[120px] px-4 text-right text-[11px] font-bold uppercase tracking-widest text-muted-foreground font-display">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {showLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={`skeleton-${i}`} className="h-[60px] border-b border-border/40 bg-background">
                    <td className="w-[300px] px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded bg-secondary/60 animate-pulse" />
                        <div className="h-3 w-48 rounded bg-secondary/60 animate-pulse" />
                      </div>
                    </td>
                    <td className="w-[100px] px-4 text-right"><div className="h-3 w-12 ml-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="w-[100px] px-4 text-right"><div className="h-3 w-12 ml-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="hidden md:table-cell w-[100px] px-4"><div className="h-4 w-16 mx-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="hidden md:table-cell w-[90px] px-4 text-right"><div className="h-3 w-10 ml-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="w-[120px] px-4"><div className="h-5 w-20 mx-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="hidden lg:table-cell w-[100px] px-4 text-right"><div className="h-3 w-12 ml-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="hidden lg:table-cell w-[160px] px-4"><div className="h-7 w-32 mx-auto rounded bg-secondary/60 animate-pulse" /></td>
                    <td className="w-[120px] px-4 text-right"><div className="h-7 w-16 ml-auto rounded bg-secondary/60 animate-pulse" /></td>
                  </tr>
                ))
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredPredictions.map((prediction, i) => (
                    <PredictionRow
                      key={prediction.id}
                      prediction={prediction}
                      index={i}
                    />
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>

          {filteredPredictions.length === 0 && !showLoading && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Brain className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-medium font-display">
                No signals for this filter
              </p>
              <p className="text-xs mt-1">
                Try selecting a different signal type
              </p>
            </div>
          )}

          {filteredPredictions.length > 0 && !showLoading && (
            <div
              ref={sentinelRef}
              className="flex items-center justify-center py-6 text-xs text-muted-foreground font-mono"
            >
              {isFetchingNextPage ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading more signals…
                </span>
              ) : hasNextPage ? (
                <span className="opacity-50">Scroll to load more</span>
              ) : (
                <span className="opacity-40">End of feed</span>
              )}
            </div>
          )}
        </div>
      </div>
      </TooltipProvider>
    </div>
  )
}
