"use client"

import { useMemo } from "react"
import { ExternalLink, TrendingUp, TrendingDown, Minus, Loader2 } from "lucide-react"
import { timeAgo, cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { useGetMarketNews } from "@/lib/api/gen/hooks/marketsController/useGetMarketNews"
import type { NewsItemDto } from "@/lib/api/gen/models/NewsItemDto"

const sentimentConfig = {
  bullish: {
    icon: TrendingUp,
    className: "bg-success/10 text-success border-success/20",
    label: "Bullish",
  },
  bearish: {
    icon: TrendingDown,
    className: "bg-destructive/10 text-destructive border-destructive/20",
    label: "Bearish",
  },
  neutral: {
    icon: Minus,
    className: "bg-muted text-muted-foreground border-border",
    label: "Neutral",
  },
}

export function NewsTab({ marketId }: { marketId: string }) {
  const { data, isLoading } = useGetMarketNews(marketId)
  const items: NewsItemDto[] = useMemo(() => data?.news ?? [], [data])

  // Generate a summary from the first few items
  const aiSummary = useMemo(() => {
    if (items.length === 0) return null
    return items
      .slice(0, 3)
      .map((n: NewsItemDto) => n.snippet || n.title)
      .join(" ")
  }, [items])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
        <p className="text-xs">No news articles yet</p>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-auto">
      {/* AI Summary */}
      {aiSummary && (
        <div className="mx-3 mt-3 mb-2 p-3 rounded-sm bg-secondary border border-primary/20 shrink-0">
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider">AI Summary</span>
          </div>
          <p className="text-xs text-foreground/80 leading-relaxed line-clamp-3">
            {aiSummary}
          </p>
        </div>
      )}

      {/* News feed */}
      <div className="flex-1">
        {items.map((item: NewsItemDto) => {
          const sentiment = sentimentConfig[item.sentiment as keyof typeof sentimentConfig] ?? sentimentConfig.neutral
          const SentimentIcon = sentiment.icon
          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 px-3 py-3 border-b border-border/50 hover:bg-secondary/50 transition-colors group"
            >
              <div className="h-8 w-8 rounded-sm bg-secondary flex items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-muted-foreground">
                  {item.source.slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-semibold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {item.title}
                  </h4>
                  <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] text-muted-foreground">{item.source}</span>
                  <span className="text-[10px] text-muted-foreground">{timeAgo(item.publishedAt)}</span>
                  <Badge
                    variant="outline"
                    className={cn("text-[9px] px-1.5 py-0 h-4 border", sentiment.className)}
                  >
                    <SentimentIcon className="h-2.5 w-2.5" />
                    {sentiment.label}
                  </Badge>
                </div>
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}
