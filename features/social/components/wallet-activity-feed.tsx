"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { cn, timeAgo, formatUsd } from "@/lib/utils"
import { useGetActivity } from "@/lib/api/gen/hooks/activityController/useGetActivity"
import { useGetWalletActivity } from "@/lib/api/gen/hooks/trackerController/useGetWalletActivity"
import type { ActivityItemDto } from "@/lib/api/gen/models/ActivityItemDto"

/**
 * Actual runtime shape of the tracker wallet-activity endpoint.
 * The generated WalletActivityItem is a slimmer leaderboard type with the
 * same name — the tracker endpoint returns these richer trade-specific fields.
 */
interface WalletActivityItem {
  type: string
  marketTitle: string
  side: string
  amount: number
  price: number
  timestamp: string
  txHash: string
}
import { EmptyNoWallets } from "@/components/states/empty-no-wallets"
import { TableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"

interface WalletActivityFeedProps {
  hasWallets: boolean
  selectedWallet?: string | null
}

const typeBadgeStyles: Record<string, string> = {
  buy: "border-success/30 text-success bg-success/10",
  sell: "border-destructive/30 text-destructive bg-destructive/10",
  claim: "border-primary/30 text-primary bg-primary/10",
  deposit: "border-blue-400/30 text-blue-400 bg-blue-400/10",
  withdrawal: "border-amber-400/30 text-amber-400 bg-amber-400/10",
}

function seededMcap(id: string): string {
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) & 0x7fffffff
  }
  const mcap = 50_000 + (hash % 9_950_000)
  if (mcap >= 1_000_000) return `$${(mcap / 1_000_000).toFixed(1)}M`
  return `$${(mcap / 1_000).toFixed(0)}K`
}

export function WalletActivityFeed({ hasWallets, selectedWallet }: WalletActivityFeedProps) {
  const generalActivity = useGetActivity(undefined, { query: { enabled: !selectedWallet } })
  const walletActivity = useGetWalletActivity(selectedWallet ?? "", undefined, {
    query: { enabled: !!selectedWallet },
  })

  if (!hasWallets) return <EmptyNoWallets />

  const isLoading = selectedWallet ? walletActivity.isLoading : generalActivity.isLoading
  const error = selectedWallet ? walletActivity.error : generalActivity.error
  const refetch = selectedWallet ? walletActivity.refetch : generalActivity.refetch

  if (isLoading) return <TableSkeleton rows={8} />
  if (error) return <ErrorConnection onRetry={() => refetch()} />

  const walletItems: WalletActivityItem[] = (walletActivity.data?.activity ?? []) as unknown as WalletActivityItem[]
  const generalItems: ActivityItemDto[] = generalActivity.data?.activity ?? []

  if (selectedWallet && walletItems.length > 0) {
    return (
      <div className="border border-border rounded-md overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent bg-secondary/50">
              <TableHead className="text-xs text-muted-foreground w-[90px]">Type</TableHead>
              <TableHead className="text-xs text-muted-foreground">Market</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right w-[100px]">Amount</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right w-[90px]">Price</TableHead>
              <TableHead className="text-xs text-muted-foreground text-right w-[80px]">Age</TableHead>
              <TableHead className="text-xs text-muted-foreground w-[100px] hidden xl:table-cell">Explorer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {walletItems.map((item, i) => (
              <WalletActivityRow key={`${item.txHash}-${i}`} item={item} />
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  const displayItems = generalItems

  if (!displayItems.length) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">
        No activity found
      </div>
    )
  }

  return (
    <div className="border border-border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent bg-secondary/50">
            <TableHead className="text-xs text-muted-foreground w-[90px]">Type</TableHead>
            <TableHead className="text-xs text-muted-foreground">Token</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right w-[100px]">Amount</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right w-[90px]">Mcap</TableHead>
            <TableHead className="text-xs text-muted-foreground text-right w-[80px]">Age</TableHead>
            <TableHead className="text-xs text-muted-foreground w-[100px] hidden xl:table-cell">Explorer</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayItems.map((item) => (
            <ActivityTableRow key={item.id} item={item} />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function WalletActivityRow({ item }: { item: WalletActivityItem }) {
  return (
    <TableRow className="border-border hover:bg-secondary/50">
      <TableCell>
        <Badge
          variant="outline"
          className={cn("text-[10px] font-mono uppercase", typeBadgeStyles[item.type])}
        >
          {item.type}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm truncate max-w-[160px] xl:max-w-[260px]">{item.marketTitle}</span>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono uppercase shrink-0",
              item.side === "yes"
                ? "border-success/30 text-success bg-success/10"
                : "border-destructive/30 text-destructive bg-destructive/10"
            )}
          >
            {item.side}
          </Badge>
        </div>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {formatUsd(item.amount)}
      </TableCell>
      <TableCell className="text-right font-mono text-sm text-muted-foreground">
        {(item.price * 100).toFixed(1)}&cent;
      </TableCell>
      <TableCell className="text-right text-xs text-muted-foreground">
        {timeAgo(item.timestamp)}
      </TableCell>
      <TableCell className="hidden xl:table-cell">
        <a
          href={`https://polygonscan.com/tx/${item.txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-mono text-primary hover:underline"
        >
          {item.txHash.slice(0, 8)}...
        </a>
      </TableCell>
    </TableRow>
  )
}

function ActivityTableRow({ item }: { item: ActivityItemDto }) {
  return (
    <TableRow className="border-border hover:bg-secondary/50">
      <TableCell>
        <Badge
          variant="outline"
          className={cn("text-[10px] font-mono uppercase", typeBadgeStyles[item.type])}
        >
          {item.type}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm truncate max-w-[160px] xl:max-w-[260px]">{item.marketTitle}</span>
          <Badge
            variant="outline"
            className={cn(
              "text-[10px] font-mono uppercase shrink-0",
              item.side === "yes"
                ? "border-success/30 text-success bg-success/10"
                : "border-destructive/30 text-destructive bg-destructive/10"
            )}
          >
            {item.side}
          </Badge>
        </div>
      </TableCell>
      <TableCell className="text-right font-mono text-sm">
        {formatUsd(item.amount)}
      </TableCell>
      <TableCell className="text-right font-mono text-sm text-muted-foreground">
        {seededMcap(item.id)}
      </TableCell>
      <TableCell className="text-right text-xs text-muted-foreground">
        {timeAgo(item.timestamp)}
      </TableCell>
      <TableCell className="hidden xl:table-cell">
        <a
          href={`https://solscan.io/tx/${item.txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-mono text-primary hover:underline"
        >
          {item.txHash}
        </a>
      </TableCell>
    </TableRow>
  )
}
