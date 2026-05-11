"use client"

import { useState } from "react"
import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn, formatUsd, formatPercent, shortenAddress } from "@/lib/utils"
import { toast } from "@/lib/toast"
import { useQueryClient } from "@tanstack/react-query"
import { useGetTop100Wallets } from "@/lib/api/gen/hooks/trackerController/useGetTop100Wallets"
import { useAddTrackedWallet } from "@/lib/api/gen/hooks/trackerController/useAddTrackedWallet"
import { TableSkeleton } from "@/components/states/table-skeleton"
import { ErrorConnection } from "@/components/states/error-connection"

type Category = "OVERALL" | "POLITICS" | "SPORTS" | "CRYPTO"
type TimePeriod = "DAY" | "WEEK" | "MONTH" | "ALL"

const CATEGORIES: { label: string; value: Category }[] = [
  { label: "Overall", value: "OVERALL" },
  { label: "Politics", value: "POLITICS" },
  { label: "Sports", value: "SPORTS" },
  { label: "Crypto", value: "CRYPTO" },
]

const TIME_PERIODS: { label: string; value: TimePeriod }[] = [
  { label: "Day", value: "DAY" },
  { label: "Week", value: "WEEK" },
  { label: "Month", value: "MONTH" },
  { label: "All", value: "ALL" },
]

export function WalletTop100() {
  const [category, setCategory] = useState<Category>("OVERALL")
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("ALL")
  const queryClient = useQueryClient()

  const { data, isLoading, error, refetch } = useGetTop100Wallets({ category, timePeriod })
  const addWallet = useAddTrackedWallet({
    mutation: {
      onSuccess: (_data, variables) => {
        toast.success(`Now tracking ${variables.data.displayName ?? 'wallet'}`)
        queryClient.invalidateQueries({ queryKey: ['tracker'] })
      },
    },
  })

  if (isLoading) return <TableSkeleton rows={10} />
  if (error) return <ErrorConnection onRetry={() => refetch()} />

  const wallets = data?.wallets ?? []

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-3">
        <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
          <SelectTrigger className="w-[140px] h-8 text-xs bg-card border-border">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value} className="text-xs">
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={timePeriod} onValueChange={(v) => setTimePeriod(v as TimePeriod)}>
          <SelectTrigger className="w-[120px] h-8 text-xs bg-card border-border">
            <SelectValue placeholder="Time Period" />
          </SelectTrigger>
          <SelectContent>
            {TIME_PERIODS.map((t) => (
              <SelectItem key={t.value} value={t.value} className="text-xs">
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!wallets.length ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <p className="text-sm">No traders found</p>
        </div>
      ) : (
        <div className="border border-border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs text-muted-foreground w-[50px]">#</TableHead>
                <TableHead className="text-xs text-muted-foreground">Wallet</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">PnL</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">ROI</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Win Rate</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Volume</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">24h</TableHead>
                <TableHead className="text-xs text-muted-foreground text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wallets.map((wallet) => (
                <TableRow key={wallet.rank} className="border-border hover:bg-secondary/50">
                  <TableCell>
                    {wallet.rank <= 3 ? (
                      <Badge
                        className={cn(
                          "text-xs font-bold px-1.5",
                          wallet.rank === 1 && "bg-yellow-500 text-black",
                          wallet.rank === 2 && "bg-gray-400 text-black",
                          wallet.rank === 3 && "bg-amber-700 text-white"
                        )}
                      >
                        #{wallet.rank}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground font-mono">{wallet.rank}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                        {wallet.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm">{wallet.displayName}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">
                          {shortenAddress(wallet.address)}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn("font-mono text-sm", wallet.pnl >= 0 ? "text-success" : "text-destructive")}>
                      {wallet.pnl >= 0 ? "+" : ""}${wallet.pnl.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn("font-mono text-sm", wallet.roi >= 0 ? "text-success" : "text-destructive")}>
                      {formatPercent(wallet.roi)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {wallet.winRate}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatUsd(wallet.volume)}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn("font-mono text-sm", wallet.change24h >= 0 ? "text-success" : "text-destructive")}>
                      {wallet.change24h >= 0 ? "+" : ""}{wallet.change24h.toFixed(1)}%
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-border px-2"
                      disabled={addWallet.isPending}
                      onClick={() => addWallet.mutate({
                        data: {
                          address: wallet.address,
                          displayName: wallet.displayName,
                          category: typeof wallet.category === 'string' ? wallet.category : undefined,
                        },
                      })}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Track
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
