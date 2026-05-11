"use client"

import { useEffect, useRef, useState, useMemo } from "react"
import { MarketHeader } from "@/features/markets/components/market-header"
import { cn } from "@/lib/utils"
import type { Market } from "@/lib/types"
import { Activity, Crosshair, ClipboardList, History, TrendingUp, Users, MessageCircle, Newspaper, Link2, ChevronDown, ChevronUp, Zap, BarChart2, AreaChart as AreaChartIcon, Copy, Info } from "lucide-react"
import Image from "next/image"
import { createChart, CandlestickSeries, ColorType } from "lightweight-charts"
import { DiamondSlider } from "@/components/ui/diamond-slider"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/* ─── Constants ─── */

const MARKET_ID = "mock-aliens-2027"
const BASE_PRICE = 0.21
const TRADERS = ["CryptoWhale","MAGAWhale","PoliticalEdge","BlueWaveDAO","ElectionAlpha","0x5e...7g8h","0x7q...9s0t","0xab...3d2f","DeltaHedge","AlphaDAO","NightOwlDAO","BullRunner","SentimentBot","WhaleAlert"]

const MOCK_MARKET: Market = {
  id: MARKET_ID,
  slug: "will-the-us-confirm-that-aliens-exist-before-2027-789-924-249",
  title: "Will the US confirm that aliens exist before 2027?",
  description: "Resolves YES if the US government officially confirms extraterrestrial life before January 1, 2027.",
  category: "science" as any,
  source: "polymarket" as any,
  imageUrl: "/landing/alien.png",
  yesPrice: BASE_PRICE,
  noPrice: 1 - BASE_PRICE,
  volume24h: 656_700,
  volumeTotal: 26_200_000,
  liquidity: 409_400,
  openInterest: 6_900_000,
  change24h: 2.5,
  createdAt: "2024-01-01T00:00:00Z",
  closesAt: "2027-01-01T00:00:00Z",
  resolvedAt: null,
  resolution: null,
  tags: ["Science","UFO"],
  eventGroupId: null,
  sparklineData: [],
  tradesToday: 1232,
  uniqueTraders: 771,
  durationType: "STANDARD",
  underlyingAsset: null,
  targetPrice: null,
  isTradeable: true,
  dflowAvailable: false,
}

/* ─── Data generators ─── */

type OB = { price: string; shares: string; total: string }

function genOB(yesPrice: number, seed: number) {
  function sr(s: number) { const x = Math.sin(s * 9301 + 49297) * 49297; return x - Math.floor(x) }
  const asks: OB[] = [], bids: OB[] = []
  for (let i = 0; i < 6; i++) {
    const ap = yesPrice + (i + 1) * 0.005 + sr(seed + i) * 0.008
    const bp = yesPrice - (i + 1) * 0.005 - sr(seed + i + 10) * 0.008
    const as_ = Math.round((2000 + sr(seed + i + 20) * 30000) * 10) / 10
    const bs = Math.round((1000 + sr(seed + i + 30) * 25000) * 10) / 10
    const fmt = (n: number) => n > 1000 ? `${(n/1000).toFixed(2)}K` : n.toFixed(2)
    const fmtUsd = (n: number, p: number) => { const v = n*p; return `$${v>1000?(v/1000).toFixed(1)+"K":v.toFixed(1)}` }
    asks.push({ price: (ap*100).toFixed(1), shares: fmt(as_), total: fmtUsd(as_, ap) })
    bids.push({ price: (bp*100).toFixed(1), shares: fmt(bs), total: fmtUsd(bs, bp) })
  }
  return { asks, bids }
}

type ActivityRow = { id: number; time: string; type: string; side: "yes"|"no"; shares: string; price: string; amount: string; txHash: string; trader: string; fresh?: boolean }
let _id = 0

function makeRow(price: number): ActivityRow {
  const isBuy = Math.random() > 0.35, isYes = Math.random() > 0.4
  const p = isYes ? price + (Math.random()-0.5)*0.015 : (1-price) + (Math.random()-0.5)*0.015
  const shares = Math.round((500 + Math.random()*35000)*100)/100
  const amt = shares * p
  const h = () => Math.floor(Math.random()*0xffff).toString(16).padStart(4,"0")
  return {
    id: ++_id, time: "just now", type: isBuy?"Buy":"Sell", side: isYes?"yes":"no",
    shares: shares>1000?`${(shares/1000).toFixed(2)}K`:shares.toFixed(2),
    price: `${(p*100).toFixed(1)}¢`,
    amount: amt>1000?`$${(amt/1000).toFixed(1)}K`:`$${amt.toFixed(1)}`,
    txHash: `0x${h()}...${h()}`, trader: TRADERS[Math.floor(Math.random()*TRADERS.length)], fresh: true,
  }
}

function initRows(price: number): ActivityRow[] {
  return Array.from({length:8},(_,i)=>{ const r=makeRow(price); r.time=`${(i+1)*2}m ago`; r.fresh=false; return r })
}

/* ─── Candlestick Chart ─── */

const TIMEFRAMES = ["1H","6H","1D","1W","1M","ALL"] as const

function MockChart({ baseProb }: { baseProb: number }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const seriesRef = useRef<any>(null)
  const priceRef = useRef(baseProb)
  const lastSecRef = useRef(0)

  useEffect(() => {
    if (!containerRef.current) return
    const chart = createChart(containerRef.current, {
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#8C8C8C", fontFamily: "'JetBrains Mono', monospace", fontSize: 11 },
      grid: { vertLines: { color: "#262626" }, horzLines: { color: "#262626" } },
      autoSize: true,
      rightPriceScale: { borderColor: "#262626", scaleMargins: { top: 0.05, bottom: 0.05 } },
      timeScale: { borderColor: "#262626", timeVisible: true, secondsVisible: false },
      crosshair: { vertLine: { color: "#D4FF2B40", labelBackgroundColor: "#D4FF2B" }, horzLine: { color: "#D4FF2B40", labelBackgroundColor: "#D4FF2B" } },
      handleScroll: false, handleScale: false,
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#22C55E", downColor: "#EF4444",
      borderUpColor: "#22C55E", borderDownColor: "#EF4444",
      wickUpColor: "#22C55E80", wickDownColor: "#EF444480",
      priceFormat: { type: "custom" as const, formatter: (p: number) => `${(p*100).toFixed(1)}%` },
    })

    // Generate seeded historical candles
    let seed = 54321
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed-1)/2147483646 }
    const endMs = Date.now() - 120_000
    const seen = new Set<number>()
    let p = baseProb
    const candles = Array.from({length:336},(_,i)=>{
      const open = p
      p = Math.max(0.02, Math.min(0.98, p + (baseProb-p)*0.02 + (rand()-0.5)*0.018))
      const high = Math.min(0.99, Math.max(open,p) + rand()*0.006)
      const low = Math.max(0.01, Math.min(open,p) - rand()*0.006)
      let sec = Math.floor((endMs - (335-i)*3_600_000)/1000)
      while (seen.has(sec)) sec++
      seen.add(sec)
      lastSecRef.current = sec
      return { time: sec as never, open, high, low, close: p }
    })
    series.setData(candles)
    chart.timeScale().fitContent()
    seriesRef.current = series
    priceRef.current = p

    return () => { chart.remove(); seriesRef.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Live tick
  useEffect(() => {
    const id = setInterval(() => {
      if (!seriesRef.current) return
      const prev = priceRef.current
      const spike = Math.random() < 0.08 ? (Math.random()-0.5)*0.04 : 0
      const next = Math.max(0.05, Math.min(0.95, prev + (baseProb-prev)*0.02 + (Math.random()-0.5)*0.018 + spike))
      priceRef.current = next
      const nowSec = Math.floor(Date.now()/1000)
      const sec = Math.max(nowSec, lastSecRef.current + 1)
      lastSecRef.current = sec
      seriesRef.current.update({ time: sec as never, open: prev, high: Math.min(0.99,Math.max(prev,next)+Math.random()*0.004), low: Math.max(0.01,Math.min(prev,next)-Math.random()*0.004), close: next })
    }, 800)
    return () => clearInterval(id)
  }, [baseProb])

  return (
    <div className="flex flex-col w-full h-full bg-background">
      <div className="flex items-center justify-between px-3 h-10 border-b border-border shrink-0 gap-2">
        <div className="flex items-center gap-1">
          <div className="flex items-center bg-secondary rounded-md border border-border p-0.5 mr-1.5">
            <div className="px-3 py-1 rounded text-xs font-bold uppercase bg-primary text-primary-foreground">Market</div>
            <div className="px-3 py-1 rounded text-xs font-bold uppercase text-muted-foreground flex items-center gap-1"><BarChart2 className="w-3.5 h-3.5"/>Depth</div>
          </div>
          <div className="w-px h-5 bg-border mx-0.5"/>
          {TIMEFRAMES.map(tf=>(
            <div key={tf} className={cn("px-2.5 py-1 rounded text-xs font-bold uppercase",tf==="1H"?"bg-primary text-primary-foreground":"text-muted-foreground")}>{tf}</div>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-bold bg-secondary border border-border">
            <AreaChartIcon className="w-4 h-4"/><span className="hidden xl:inline">Candles</span><ChevronDown className="w-3 h-3 text-muted-foreground"/>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-medium text-muted-foreground border border-border bg-secondary">
            <TrendingUp className="w-4 h-4"/><span className="hidden xl:inline">Indicators</span>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">
        <div ref={containerRef} className="w-full h-full"/>
      </div>
    </div>
  )
}

/* ─── Order Book ─── */

function MockOrderBook({ asks, bids, yesPrice }: { asks: OB[]; bids: OB[]; yesPrice: number }) {
  const bidPct = Math.round(yesPrice*100), askPct = 100-bidPct
  return (
    <div className="flex flex-col w-full h-full bg-background border-l border-border overflow-hidden">
      <div className="flex items-center justify-between px-3 h-10 border-b border-border shrink-0">
        <span className="text-xs font-bold">Order Book (Yes)</span>
        <span className="text-xs font-mono text-muted-foreground">0.1¢</span>
      </div>
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border shrink-0">
        <span className="text-[10px] font-bold text-success">B {bidPct}%</span>
        <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-destructive/30">
          <div className="h-full bg-destructive rounded-full" style={{width:`${askPct}%`}}/>
        </div>
        <span className="text-[10px] font-bold text-destructive">{askPct}% S</span>
      </div>
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="px-2 pt-1.5 pb-1 flex text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
          <span className="flex-1">Price (¢)</span><span className="w-16 text-right">Shares</span><span className="w-16 text-right">Total</span>
        </div>
        {asks.map((r,i)=>(
          <div key={`ask-${i}`} className="flex items-center px-2 py-[3px] text-[11px] font-mono relative transition-colors duration-150">
            <div className="absolute inset-y-0 right-0 bg-destructive/10" style={{width:`${30+i*12}%`}}/>
            <span className="flex-1 text-destructive font-semibold relative z-10">{r.price}¢</span>
            <span className="w-16 text-right text-foreground relative z-10">{r.shares}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{r.total}</span>
          </div>
        ))}
        <div className="flex items-center justify-between px-2 py-1.5 border-y border-border my-0.5">
          <span className="text-[10px] text-muted-foreground">Spread</span>
          <span className="text-[10px] font-mono text-muted-foreground">0.5¢</span>
          <span className="text-[10px] font-mono text-muted-foreground">1.19%</span>
        </div>
        {bids.map((r,i)=>(
          <div key={`bid-${i}`} className="flex items-center px-2 py-[3px] text-[11px] font-mono relative transition-colors duration-150">
            <div className="absolute inset-y-0 right-0 bg-success/10" style={{width:`${50-i*8}%`}}/>
            <span className="flex-1 text-success font-semibold relative z-10">{r.price}¢</span>
            <span className="w-16 text-right text-foreground relative z-10">{r.shares}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{r.total}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Activity ─── */

const TABS = [
  {key:"activity",label:"Activity",Icon:Activity},{key:"positions",label:"Positions",Icon:Crosshair},
  {key:"openOrders",label:"Open Orders",Icon:ClipboardList},{key:"orderHistory",label:"Order History",Icon:History},
  {key:"topTraders",label:"Top Traders",Icon:TrendingUp},{key:"holders",label:"Holders",Icon:Users},
  {key:"comments",label:"Comments",Icon:MessageCircle},{key:"news",label:"News",Icon:Newspaper},{key:"related",label:"Related",Icon:Link2},
]

function MockActivity({ rows, tradeCount, traderCount, volume }: { rows: ActivityRow[]; tradeCount: number; traderCount: number; volume: number }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center border-b border-border px-4 h-11 overflow-x-auto [&::-webkit-scrollbar]:hidden shrink-0">
        {TABS.map(t=>(
          <div key={t.key} className={cn("flex items-center gap-1.5 px-3 h-full text-[12px] whitespace-nowrap",t.key==="activity"?"text-foreground font-bold border-b-2 border-primary":"text-muted-foreground")}>
            <t.Icon className="h-[13px] w-[13px]"/>{t.label}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border/50 shrink-0">
        <div className="flex gap-0.5">
          {["All","Buys","Sells","Large"].map(f=>(
            <div key={f} className={cn("px-2.5 py-1 rounded text-[11px] font-semibold",f==="All"?"bg-primary text-primary-foreground":"text-muted-foreground")}>{f}</div>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">Volume: <b className="text-foreground">${(volume/1000).toFixed(1)}K</b></span>
        <span className="text-[11px] text-muted-foreground">Trades: <b className="text-foreground">{tradeCount.toLocaleString()}</b></span>
        <span className="text-[11px] text-muted-foreground">Traders: <b className="text-foreground">{traderCount}</b></span>
      </div>
      <div className="overflow-hidden">
        <table className="w-full border-collapse text-xs">
          <thead><tr className="border-b border-border/50">
            {["Time","Type","Side","Shares","Price","Amount","TX Hash","Trader"].map(h=>(
              <th key={h} className={cn("px-3 py-1.5 font-medium text-muted-foreground uppercase tracking-wider text-[10px]",["Time","Type","Side"].includes(h)?"text-left":"text-right")}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={r.id} className={cn("border-b border-border/40 transition-colors duration-500",r.fresh&&i===0?"bg-primary/[0.07]":"")}>
                <td className="px-3 py-1.5 font-mono text-muted-foreground text-[11px]">{r.time}</td>
                <td className={cn("px-3 py-1.5 font-medium text-[11px]",r.type==="Buy"?"text-success":"text-destructive")}>{r.type}</td>
                <td className="px-3 py-1.5"><span className={cn("uppercase font-bold text-[11px]",r.side==="yes"?"text-success":"text-destructive")}>{r.side.toUpperCase()}</span></td>
                <td className="px-3 py-1.5 text-right font-mono text-foreground text-[11px]">{r.shares}</td>
                <td className="px-3 py-1.5 text-right font-mono text-foreground text-[11px]">{r.price}</td>
                <td className="px-3 py-1.5 text-right font-mono text-foreground text-[11px]">{r.amount}</td>
                <td className="px-3 py-1.5 text-right font-mono text-muted-foreground text-[11px]">{r.txHash}</td>
                <td className="px-3 py-1.5 text-right font-mono text-muted-foreground text-[11px]">{r.trader}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ─── Trading Panel ─── */

function MockTradingPanel({ market }: { market: Market }) {
  const price = market.yesPrice
  const amount = 50
  const shares = Math.floor(amount / price)
  const payout = shares * 1
  const profit = payout - amount
  const profitPercent = Math.round((profit / amount) * 100)
  const fee = 0.48
  const feePercent = "0.95"
  const walletBalance = "1,842.50"
  const maxBuyShares = Math.floor(parseFloat(walletBalance.replace(/,/g, "")) / price)

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-card border-l border-border">
      {/* Header — Trade / Auto */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-3 border-b border-border">
        <div className="flex items-end gap-5">
          <div className="flex flex-col items-center gap-2">
            <span className="text-[14px] font-display leading-none text-foreground font-semibold">Trade</span>
            <span className="h-0.5 w-8 bg-primary" />
          </div>
          <div className="flex items-center gap-1.5 pb-2.5">
            <span className="text-[14px] font-display leading-none text-muted-foreground/70 font-medium">Auto</span>
            <span className="rounded-sm bg-[#2A2A1A] border border-[#5A5A2A] px-1.5 py-px text-[9px] font-bold leading-none text-primary font-mono">SOON</span>
          </div>
        </div>
      </div>

      <div className="flex-1 min-w-0 overflow-y-auto">
        {/* Wallet Row */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-medium font-display truncate text-foreground">0x7a...4f2E</span>
            <Copy className="h-3 w-3 text-muted-foreground" />
          </div>
          <span className="text-[13px] font-semibold font-mono text-foreground">${walletBalance}</span>
        </div>

        {/* Position Box */}
        <div className="flex flex-col gap-1 px-4 py-2.5 border-b border-border">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground tracking-[0.6px] uppercase font-mono">Position</span>
            <span className="text-[10px] text-muted-foreground font-mono">YES</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium font-display">250 shares @ $0.21</span>
            <span className="text-[12px] font-semibold font-mono">$52.50</span>
          </div>
          <span className="text-[12px] font-semibold font-mono text-success">+$2.50 (+5.0%)</span>
        </div>

        {/* Buy / Sell Tabs */}
        <div className="flex px-4 pt-3">
          <div className="flex-1 flex items-center justify-center py-2.5 text-[13px] font-display border-b-2 bg-success/10 text-success border-success font-bold">Buy</div>
          <div className="flex-1 flex items-center justify-center py-2.5 text-[13px] font-display border-b-2 text-muted-foreground border-border font-semibold">Sell</div>
        </div>

        {/* Outcome — YES/NO cards */}
        <div className="flex gap-2 px-4 pt-3">
          <div className="flex-1 flex items-center justify-between px-3 py-2.5 border bg-success/10 text-success border-success font-display">
            <span className="text-[13px] font-bold">YES</span>
            <span className="text-[13px] font-bold font-mono text-success">{Math.round(price * 100)}&cent;</span>
          </div>
          <div className="flex-1 flex items-center justify-between px-3 py-2.5 border bg-[#0A0A0A] text-muted-foreground border-border font-display">
            <span className="text-[13px] font-bold">NO</span>
            <span className="text-[13px] font-bold font-mono text-muted-foreground">{Math.round((1 - price) * 100)}&cent;</span>
          </div>
        </div>

        {/* Order Tabs — Market / Limit / More */}
        <div className="flex items-end justify-between px-4 pt-3">
          <div className="flex items-end gap-5">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[13px] font-display leading-none text-foreground font-semibold">Market</span>
              <span className="h-0.5 w-9 bg-primary" />
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="text-[13px] font-display leading-none text-muted-foreground font-medium">Limit</span>
              <span className="h-0.5 w-9 bg-transparent" />
            </div>
          </div>
          <div className="pb-1.5">
            <span className="flex items-center gap-1 text-[12px] font-display text-muted-foreground font-medium">More <ChevronDown className="h-3 w-3" /></span>
          </div>
        </div>

        {/* Amount / Slider / Total */}
        <div className="flex flex-col gap-2 px-4 pt-3.5">
          {/* Amount field */}
          <div className="flex items-center justify-between bg-[#0A0A0A] border border-border px-3 h-11">
            <span className="text-[12px] leading-none text-muted-foreground font-display">Amount</span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[13px] leading-none font-semibold font-mono text-foreground">50.00</span>
              <span className="text-[11px] leading-none text-muted-foreground font-display">USD</span>
            </div>
          </div>

          {/* Diamond Percentage Slider */}
          <div className="px-1 py-2">
            <DiamondSlider value={[50]} onValueChange={() => {}} />
          </div>

          {/* Total field */}
          <div className="flex items-center justify-between bg-[#0A0A0A] border border-border px-3 h-11">
            <span className="text-[12px] leading-none text-muted-foreground font-display">Total</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] leading-none font-semibold font-mono text-foreground">{amount.toFixed(2)}</span>
              <span className="text-[11px] leading-none text-muted-foreground font-display">USDC</span>
            </div>
          </div>
        </div>

        {/* Info block — Available / Max Buy / Est. Fee */}
        <div className="flex flex-col gap-1.5 px-4 pt-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-muted-foreground font-display">Available</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs max-w-[220px]">
                  Funds in your trading wallet available to spend on this order.
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium font-mono text-foreground">{walletBalance}</span>
              <span className="text-[11px] text-muted-foreground font-display">USDC</span>
              <span className="block h-3.5 w-3.5 rounded-full bg-primary shrink-0" />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-display text-success">Max Buy</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium font-mono text-foreground">{maxBuyShares.toLocaleString()}</span>
              <span className="text-[11px] text-muted-foreground font-display">SHARES</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground font-display">Est. Fee ({feePercent}%)</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium font-mono text-foreground">{fee.toFixed(2)}</span>
              <span className="text-[11px] text-muted-foreground font-display">USDC</span>
            </div>
          </div>
        </div>

        {/* IF YOU WIN box */}
        <div className="px-4 pt-2.5">
          <div className="flex flex-col gap-1.5 bg-[#0A0A0A] border border-border px-3 py-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground tracking-[0.6px] uppercase font-mono">If You Win</span>
              <span className="text-[10px] text-muted-foreground font-mono">Market</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-display">Total Payout</span>
              <span className="text-[11px] font-semibold font-mono text-foreground">${payout.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-display">Profit</span>
              <span className="text-[11px] font-semibold font-mono text-success">
                +${Math.abs(profit).toFixed(2)}{" "}
                <span className="text-muted-foreground">(+{profitPercent}%)</span>
              </span>
            </div>
          </div>
        </div>

        {/* Execute Button */}
        <div className="px-4 pt-3.5">
          <div className="w-full h-12 text-[14px] font-bold flex items-center justify-center gap-2.5 tracking-[0.3px] font-display bg-success text-white shadow-[0_0_20px_rgba(34,197,94,0.2)]">
            <Zap className="h-4 w-4" />Buy YES
          </div>
        </div>

        {/* Take Profit / Stop Loss toggle */}
        <div className="flex items-center justify-between px-4 py-3 mt-1">
          <div className="flex items-center gap-2">
            <div className="h-3.5 w-3.5 rounded-sm border flex items-center justify-center border-border bg-secondary/50 shrink-0" />
            <span className="text-[12px] text-muted-foreground font-display">Take Profit / Stop Loss</span>
          </div>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </div>

        {/* Routing footer */}
        <div className="flex flex-col items-center gap-0.5 border-t border-border px-4 py-2.5">
          <p className="text-[11px] text-muted-foreground text-center font-display">Routed via Polymarket</p>
        </div>

        {/* Advanced Settings */}
        <div className="border-t border-border">
          <div className="w-full flex items-center justify-between px-4 py-3">
            <span className="text-[12px] font-medium font-display text-foreground">Advanced Settings</span>
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Main Terminal ─── */

export function MockMarketTerminal() {
  const [livePrice, setLivePrice] = useState(BASE_PRICE)
  const [obTick, setObTick] = useState(0)
  const [rows, setRows] = useState<ActivityRow[]>([])
  const [tradeCount, setTradeCount] = useState(1232)
  const [traderCount, setTraderCount] = useState(771)
  const [volume, setVolume] = useState(631400)
  const livePriceRef = useRef(BASE_PRICE)

  useEffect(() => {
    setRows(initRows(BASE_PRICE))
  }, [])

  useEffect(() => {
    const id = setInterval(() => setObTick(t => t+1), 600)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const id = setInterval(() => {
      const row = makeRow(livePriceRef.current)
      setRows(prev => [row, ...prev.map((r,i) => {
        if (i===0 && r.time==="just now") return {...r, time:"1m ago", fresh:false}
        const m = r.time.match(/^(\d+)m ago$/)
        return m ? {...r, time:`${+m[1]+1}m ago`, fresh:false} : {...r, fresh:false}
      })].slice(0,8))
      setTradeCount(c => c+1)
      const amt = parseFloat(row.amount.replace(/[$K]/g,"")) * (row.amount.includes("K")?1000:1)
      setVolume(v => v+amt)
      if (Math.random()>0.6) setTraderCount(c => c+1)
    }, 1200)
    return () => clearInterval(id)
  }, [])

  const market = useMemo<Market>(() => ({...MOCK_MARKET, yesPrice: livePrice, noPrice: +(1-livePrice).toFixed(4)}), [livePrice])
  const {asks, bids} = useMemo(() => genOB(livePrice, obTick), [livePrice, obTick])

  const handlePriceUpdate = (p: number) => { livePriceRef.current = p; setLivePrice(p) }

  return (
    <div className="w-full flex flex-col overflow-hidden bg-background text-foreground text-left pointer-events-none select-none">
      <MarketHeader market={market} isStarred={false} onShareClick={()=>{}} onStarClick={()=>{}} onAlertClick={()=>{}} minimal/>
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex flex-col overflow-hidden" style={{width:"78%"}}>
          <div className="flex overflow-hidden" style={{height:"55%"}}>
            <div className="overflow-hidden" style={{width:"78%"}}>
              <MockChart baseProb={BASE_PRICE}/>
            </div>
            <div className="overflow-hidden" style={{width:"22%"}}>
              <MockOrderBook asks={asks} bids={bids} yesPrice={livePrice}/>
            </div>
          </div>
          <div className="overflow-hidden border-t border-border" style={{height:"45%"}}>
            <MockActivity rows={rows} tradeCount={tradeCount} traderCount={traderCount} volume={volume}/>
          </div>
        </div>
        <div className="overflow-hidden" style={{width:"22%"}}>
          <MockTradingPanel market={market}/>
        </div>
      </div>
    </div>
  )
}

export function MockMarketTerminalMobile() {
  return <MockMarketTerminal/>
}
