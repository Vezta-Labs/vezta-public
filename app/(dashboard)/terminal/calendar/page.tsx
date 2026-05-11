"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, List, CalendarDays } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { MarketsSubnav } from "@/features/markets/components/markets-subnav"
import { PriceTicker } from "@/features/markets/components/price-ticker"

export default function MarketCalendarPage() {
  const [view, setView] = useState<"month" | "week">("month")
  
  return (
    <div className="flex flex-col h-full bg-background">
      <PriceTicker />
      <MarketsSubnav />
      {/* SubHeader */}
      <div className="flex items-center justify-between h-[52px] px-8 border-b border-border shrink-0">
        <div className="flex items-center gap-4">
          <CalendarDays className="h-[18px] w-[18px] text-primary" />
          <h1 className="text-base font-semibold text-foreground tracking-tight">Resolution Calendar</h1>
          <span className="text-base text-muted-foreground">·</span>
          
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-[100px] text-center">March 2026</span>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 bg-secondary/50 rounded-md border border-border">
            <button 
              onClick={() => setView("month")}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-sm transition-all",
                view === "month" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Month
            </button>
            <button 
              onClick={() => setView("week")}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-sm transition-all",
                view === "week" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Week
            </button>
          </div>
          
          <div className="flex items-center gap-1">
            {["All", "Crypto", "Politics", "Sports"].map((cat) => (
              <button 
                key={cat}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-full border transition-all",
                  cat === "All" ? "bg-secondary text-foreground border-border" : "bg-transparent text-muted-foreground border-transparent hover:bg-secondary/50 hover:text-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CalendarContent */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-[1440px] mx-auto p-4 md:p-8 flex gap-6">
          {/* Calendar Grid */}
          <div className="flex-1 flex flex-col min-w-0 bg-card border border-border rounded-lg overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/30">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                <div key={day} className="py-3 text-center text-xs font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 grid-rows-5 flex-1 min-h-[600px]">
              {Array.from({ length: 35 }).map((_, i) => {
                const day = i - 1 // Simple offset for March 2026
                const isCurrentMonth = day >= 1 && day <= 31
                const hasResolution = day === 10 || day === 15 || day === 24
                
                return (
                  <div key={i} className={cn(
                    "border-r border-b border-border p-3 flex flex-col gap-2 transition-colors hover:bg-secondary/20",
                    !isCurrentMonth && "bg-secondary/10 opacity-30",
                    "min-h-[120px]"
                  )}>
                    <span className={cn(
                      "text-sm font-medium",
                      day === 8 ? "text-primary" : "text-muted-foreground"
                    )}>{isCurrentMonth ? day : ""}</span>
                    
                    {hasResolution && (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full bg-success/20 rounded-full overflow-hidden">
                          <div className="h-full bg-success w-full" />
                        </div>
                        <span className="text-[10px] font-medium text-success">3 Markets Resolving</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* UpcomingSidebar */}
          <div className="w-[320px] shrink-0 space-y-4">
            <div className="bg-card border border-border rounded-lg overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-border bg-background">
                <h3 className="text-sm font-semibold">Upcoming Resolutions</h3>
                <List className="h-4 w-4 text-muted-foreground" />
              </div>
              
              <div className="flex flex-col">
                {[
                  { date: "Mar 10", title: "Will BTC hit $100k?", prob: "68%" },
                  { date: "Mar 15", title: "Fed Rate Cut Decision", prob: "15%" },
                  { date: "Mar 24", title: "Apple Spring Event", prob: "92%" },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 items-center p-3 border-b border-border hover:bg-secondary/30 transition-colors cursor-pointer group">
                    <div className="flex flex-col items-center justify-center bg-secondary border border-border rounded-md h-12 w-12 shrink-0">
                      <span className="text-[10px] font-medium text-muted-foreground uppercase">{item.date.split(' ')[0]}</span>
                      <span className="text-sm font-semibold">{item.date.split(' ')[1]}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] font-medium text-success">{item.prob} YES</span>
                        <div className="h-1 w-1 rounded-full bg-border" />
                        <span className="text-[11px] font-medium text-muted-foreground">Vol: $1.2M</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 flex justify-center">
                <Button variant="ghost" className="w-full text-xs font-medium text-muted-foreground hover:text-foreground">
                  View All Settlements
                </Button>
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-lg p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-primary">Sync Calendar</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Add market resolutions to your Google or Apple calendar to never miss a settlement.
              </p>
              <Button className="w-full bg-primary text-primary-foreground font-semibold h-9 text-xs">
                Connect Calendar
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
