"use client"

import Link from "next/link"
import type { RelatedMarketRow } from "@/lib/mock/related-markets"
import { formatPrice, formatUsd, formatPercent, cn } from "@/lib/utils"

export function RelatedTab({
  relatedMarkets,
}: {
  relatedMarkets: RelatedMarketRow[]
}) {
  return (
    <div className="overflow-auto h-full">
      <table className="w-full border-collapse text-xs">
        <thead className="sticky top-0 bg-background z-10">
          <tr>
            <th className="px-3 py-2 text-left font-medium text-muted-foreground uppercase tracking-wider w-[40%]">
              Market
            </th>
            <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">
              Correlation
            </th>
            <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">
              Price
            </th>
            <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">
              24h Change
            </th>
            <th className="px-3 py-2 text-right font-medium text-muted-foreground uppercase tracking-wider">
              Volume
            </th>
          </tr>
        </thead>
        <tbody>
          {relatedMarkets.map((row) => (
            <tr
              key={row.id}
              className="border-b border-border/50 hover:bg-secondary/50 transition-colors"
            >
              <td className="px-3 py-2">
                <Link
                  href={`/market/${row.slug}`}
                  className="text-foreground hover:text-primary truncate block"
                >
                  {row.title}
                </Link>
              </td>
              <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                {(row.correlation * 100).toFixed(0)}%
              </td>
              <td className="px-3 py-2 text-right font-mono text-success">
                {formatPrice(row.yesPrice)}
              </td>
              <td
                className={cn(
                  "px-3 py-2 text-right font-mono",
                  row.change24h >= 0 ? "text-success" : "text-destructive"
                )}
              >
                {formatPercent(row.change24h)}
              </td>
              <td className="px-3 py-2 text-right font-mono text-muted-foreground">
                {formatUsd(row.volume24h)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
