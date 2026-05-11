"use client"

import { useMemo, useState } from "react"
import { Calendar, ChevronLeft, ChevronRight, HelpCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { winRateTailwindFromPoints } from "@/lib/share-card/win-rate-display"
import { useBalanceVisibility, HIDDEN_VALUE } from "@/hooks/use-balance-visibility"
interface DailyPnl {
  date: string
  pnl: number
  trades: number
}
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useGetPnlCalendar } from "@/lib/api/gen/hooks/portfolioController"

function getDayCellColor(day: DailyPnl): string {
  if (day.trades === 0) return "bg-[#1A1A1A]"
  if (day.pnl > 0) {
    const abs = Math.abs(day.pnl)
    if (abs > 200) return "bg-[#22C55ECC]"
    if (abs > 100) return "bg-[#22C55E99]"
    return "bg-[#22C55E66]"
  }
  const abs = Math.abs(day.pnl)
  if (abs > 200) return "bg-[#EF4444CC]"
  if (abs > 100) return "bg-[#EF444499]"
  return "bg-[#EF444466]"
}

function getDayTextColor(day: DailyPnl): string {
  if (day.trades === 0) return "text-[#6A6A6A]"
  return "text-white"
}

function getWinRateColor(winRate: number): string {
  return winRateTailwindFromPoints(winRate)
}

function getProfitFactorColor(profitFactor: number): string {
  if (profitFactor <= 0) return "text-foreground"
  if (profitFactor < 1) return "text-destructive"
  if (profitFactor >= 1.5) return "text-success"
  return "text-foreground"
}

const DOW_LABELS = ["S", "M", "T", "W", "T", "F", "S"]
const MONTH_NAMES_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

export function PnlCalendar() {
  const { visible: balanceVisible } = useBalanceVisibility()
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())
  const [pickerOpen, setPickerOpen] = useState(false)

  const { data: pnlData } = useGetPnlCalendar({
    month: `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`,
  })

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }
  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }
  const isCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth()

  const calendarData = useMemo(() => {
    const year = viewYear
    const month = viewMonth
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const firstDayOfWeek = new Date(year, month, 1).getDay()

    let wins = 0
    let losses = 0
    let totalProfit = 0
    let totalLoss = 0

    const days: (DailyPnl | null)[] = []
    for (let i = 0; i < firstDayOfWeek; i++) days.push(null)

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const apiDay = pnlData?.days?.find((dd) => dd.date === dateStr)
      if (apiDay) {
        const pnl = apiDay.pnl
        if (pnl > 0) { wins++; totalProfit += pnl }
        else if (pnl < 0) { losses++; totalLoss += Math.abs(pnl) }
        days.push({ date: apiDay.date, pnl, trades: apiDay.tradesCount })
      } else {
        days.push({ date: dateStr, pnl: 0, trades: 0 })
      }
    }
    while (days.length % 7 !== 0) days.push(null)

    const totalTrades = wins + losses
    const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? 99 : 0

    return { days, firstDayOfWeek, daysInMonth, winRate, profitFactor }
  }, [pnlData, viewYear, viewMonth])

  const rows = useMemo(() => {
    const days = calendarData?.days ?? []
    const result: (DailyPnl | null)[][] = []
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7))
    }
    return result
  }, [calendarData?.days])

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground font-display">
          PnL Calendar
        </span>
      </div>

      {/* Month picker */}
      <div className="flex items-center justify-center gap-0.5">
        <button
          onClick={goPrevMonth}
          aria-label="Previous month"
          className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button className="flex-1 h-7 flex items-center justify-center rounded text-xs font-semibold text-foreground font-display hover:bg-accent transition-colors cursor-pointer">
              {MONTH_NAMES_SHORT[viewMonth]} {viewYear}
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="center"
            className="w-[260px] p-3 bg-card border-border"
          >
            <MonthYearPicker
              year={viewYear}
              month={viewMonth}
              today={today}
              onSelect={(y, m) => {
                setViewYear(y)
                setViewMonth(m)
                setPickerOpen(false)
              }}
              onYearChange={(y) => setViewYear(y)}
            />
          </PopoverContent>
        </Popover>
        <button
          onClick={goNextMonth}
          disabled={isCurrentMonth}
          aria-label="Next month"
          className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-3">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-[2px] bg-success" />
          <span className="text-[10px] font-medium text-muted-foreground font-display">
            Profit
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-[2px] bg-destructive" />
          <span className="text-[10px] font-medium text-muted-foreground font-display">
            Loss
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-[2px] bg-[#1A1A1A]" />
          <span className="text-[10px] font-medium text-muted-foreground font-display">
            No Trade
          </span>
        </div>
      </div>

      {/* Day-of-week headers */}
      <div className="grid grid-cols-7 gap-1">
        {DOW_LABELS.map((label, i) => (
          <span
            key={i}
            className="text-[11px] font-medium text-muted-foreground text-center font-display"
          >
            {label}
          </span>
        ))}
      </div>

      {/* Calendar grid */}
      <TooltipProvider delayDuration={0} skipDelayDuration={0} disableHoverableContent>
      <div className="space-y-1">
        {rows.map((row, ri) => (
          <div key={ri} className="grid grid-cols-7 gap-1">
            {row.map((day, ci) => {
              if (!day) {
                return (
                  <div
                    key={ci}
                    className="h-8 rounded bg-[#0A0A0A]"
                  />
                )
              }

              const dayNum = new Date(day.date + "T00:00:00").getDate()

              return (
                <Tooltip key={ci}>
                  <TooltipTrigger asChild>
                    <div
                      className={cn(
                        "h-8 rounded flex items-center justify-center cursor-pointer transition-colors hover:brightness-110",
                        getDayCellColor(day)
                      )}
                    >
                      <span
                        className={cn(
                          "text-[10px] font-medium font-mono",
                          getDayTextColor(day)
                        )}
                      >
                        {dayNum}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    sideOffset={6}
                    className="pointer-events-none bg-[#1f1f1f] border border-[#3a3a3a] p-3 shadow-xl"
                  >
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.5px]">
                        {new Date(day.date + "T00:00:00").toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric" }
                        )}
                      </div>
                      {day.trades > 0 ? (
                        <>
                          <div
                            className={cn(
                              "text-sm font-bold font-mono",
                              day.pnl >= 0
                                ? "text-success"
                                : "text-destructive"
                            )}
                          >
                            {balanceVisible
                              ? `${day.pnl >= 0 ? "+" : ""}$${Math.abs(day.pnl).toLocaleString()}`
                              : HIDDEN_VALUE}
                          </div>
                          <div className="text-[10px] font-medium text-muted-foreground">
                            {day.trades} trades executed
                          </div>
                        </>
                      ) : (
                        <div className="text-[10px] font-medium text-muted-foreground">
                          No activity
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        ))}
      </div>
      </TooltipProvider>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Stats row */}
      <div className="flex justify-between">
        <div className="flex flex-col items-center flex-1">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[1.5px] font-display">
              Win Rate
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="What is Win Rate?"
                  className="text-muted-foreground/50 hover:text-foreground transition-colors cursor-help"
                >
                  <HelpCircle className="h-3 w-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                sideOffset={6}
                className="max-w-[220px] bg-[#1f1f1f] border border-[#3a3a3a] p-2.5 shadow-xl"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-foreground">
                    Win Rate
                  </div>
                  <div className="text-[10px] text-muted-foreground leading-snug">
                    Percentage of trades closed at a profit this month.
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
          <span
            className={cn(
              "text-base font-bold font-mono",
              balanceVisible
                ? getWinRateColor(calendarData?.winRate ?? 0)
                : "text-foreground"
            )}
          >
            {balanceVisible ? `${(calendarData?.winRate ?? 0).toFixed(1)}%` : HIDDEN_VALUE}
          </span>
        </div>
        <div className="flex flex-col items-center flex-1">
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[1.5px] font-display">
              Profit Factor
            </span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="What is Profit Factor?"
                  className="text-muted-foreground/50 hover:text-foreground transition-colors cursor-help"
                >
                  <HelpCircle className="h-3 w-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                sideOffset={6}
                className="max-w-[220px] bg-[#1f1f1f] border border-[#3a3a3a] p-2.5 shadow-xl"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-foreground">
                    Profit Factor
                  </div>
                  <div className="text-[10px] text-muted-foreground leading-snug">
                    Gross profit divided by gross loss. Above 1 means you&apos;re
                    profitable overall.
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
          <span
            className={cn(
              "text-base font-bold font-mono",
              balanceVisible
                ? getProfitFactorColor(calendarData?.profitFactor ?? 0)
                : "text-foreground"
            )}
          >
            {balanceVisible ? (calendarData?.profitFactor ?? 0).toFixed(1) : HIDDEN_VALUE}
          </span>
        </div>
      </div>
    </div>
  )
}

function MonthYearPicker({
  year,
  month,
  today,
  onSelect,
  onYearChange,
}: {
  year: number
  month: number
  today: Date
  onSelect: (year: number, month: number) => void
  onYearChange: (year: number) => void
}) {
  const todayYear = today.getFullYear()
  const todayMonth = today.getMonth()

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onYearChange(year - 1)}
          aria-label="Previous year"
          className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-foreground font-mono">
          {year}
        </span>
        <button
          onClick={() => onYearChange(year + 1)}
          disabled={year >= todayYear}
          aria-label="Next year"
          className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {MONTH_NAMES_SHORT.map((name, idx) => {
          const isSelected = idx === month
          const isFuture =
            year > todayYear || (year === todayYear && idx > todayMonth)
          const isThisMonth = year === todayYear && idx === todayMonth
          return (
            <button
              key={name}
              onClick={() => !isFuture && onSelect(year, idx)}
              disabled={isFuture}
              className={cn(
                "h-8 rounded text-xs font-medium font-display transition-colors cursor-pointer",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : isFuture
                  ? "text-muted-foreground/30 cursor-not-allowed"
                  : isThisMonth
                  ? "text-primary border border-primary/40 hover:bg-accent"
                  : "text-foreground hover:bg-accent"
              )}
            >
              {name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
