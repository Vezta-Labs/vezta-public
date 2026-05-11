"use client"

import { Button } from "@/components/ui/button"
import { shortenAddress, formatUsd, timeAgo, getExplorerTxUrl } from "@/lib/utils"
import { Wallet, Download, ArrowDownLeft, ArrowUpRight, ExternalLink } from "lucide-react"
import Image from "next/image"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { useGetSubWallets } from "@/lib/api/gen/hooks/walletController"
import { useGetTransactions } from "@/lib/api/gen/hooks/accountController"
import { useGetConnectedWallets } from "@/lib/api/gen/hooks/userController/useGetConnectedWallets"

export function SettingsWallet({
  onDepositClick,
}: {
  onConnectClick?: () => void
  onDepositClick?: () => void
} = {}) {
  const { data: walletsData } = useGetSubWallets()
  const { data: txData } = useGetTransactions()
  const { data: connectedData } = useGetConnectedWallets()

  const polygon = walletsData?.polygon
  const solana = walletsData?.solana

  const connectedWallets = (connectedData as { wallets?: { address: string; chain: string; isPrimary: boolean; connectedAt: string }[] })?.wallets ?? []

  const transactions = (txData?.transactions ?? []).map((t: Record<string, unknown>) => ({
    id: t.id as string,
    type: t.type as 'deposit' | 'withdrawal' | 'onramp',
    chain: (t.chain as string) || 'unknown',
    amount: parseFloat(t.amount as string),
    status: t.status as 'completed' | 'pending',
    txHash: t.txHash as string,
    createdAt: t.createdAt as string,
  }))

  const handleExportCsv = async () => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1"}/account/transactions/export`,
        { credentials: "include" }
      )
      if (!res.ok) throw new Error("Export failed")
      const csv = await res.text()
      const blob = new Blob([csv], { type: "text/csv" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `vezta-transactions-${new Date().toISOString().split("T")[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Transaction history exported")
    } catch {
      toast.error("Failed to export transactions")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between w-full">
        <h2 className="text-2xl font-bold text-foreground">Wallet &amp; Security</h2>
      </div>

      {/* Identity Wallets */}
      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <h3 className="text-[15px] font-semibold text-foreground">Connected Wallets (Identity)</h3>

        <div className="flex flex-col gap-3 w-full">
          {connectedWallets.length === 0 && (
            <div className="text-sm text-muted-foreground py-4 text-center">No wallets connected</div>
          )}
          {connectedWallets.map((w) => (
            <div
              key={w.address}
              className="flex items-center justify-between p-3.5 bg-secondary border border-border rounded-md w-full"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-[#AB9FF2] flex items-center justify-center shrink-0">
                  <Wallet className="h-4 w-4 text-white" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground capitalize">{w.chain} Wallet</span>
                  <span className="text-xs font-mono text-muted-foreground">
                    {shortenAddress(w.address)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {w.isPrimary && (
                  <div className="bg-primary-tint-20 text-primary text-xs font-medium px-2.5 py-1 rounded">
                    Primary
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-Wallets */}
      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-foreground">Trading Sub-Wallets</h3>
          <span className="text-xs text-muted-foreground">Managed by Vezta</span>
        </div>

        <div className="flex flex-col gap-3 w-full">
          {/* Polygon Wallet */}
          <div className="flex items-center justify-between p-3.5 bg-secondary border border-border rounded-md w-full">
            <div className="flex items-center gap-3">
              <Image src="/polygon/logo.svg" alt="Polygon" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">Polygon Wallet</span>
                  <span
                    className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: 'rgba(130, 71, 229, 0.15)', color: '#8247E5' }}
                  >
                    Polymarket
                  </span>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {polygon?.address ? `${polygon.address.slice(0, 6)}...${polygon.address.slice(-4)}` : '---'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-sm font-bold font-mono text-foreground">${polygon?.balance?.usdc ?? '0.00'}</span>
                <span className="text-[10px] text-muted-foreground">{polygon?.balance?.positions ?? 0} positions</span>
              </div>
              {polygon?.deployed && (
                <div className="flex items-center gap-1 px-2 py-1 rounded bg-success/10">
                  <div className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span className="text-[9px] font-bold text-success uppercase">Deployed</span>
                </div>
              )}
            </div>
          </div>

          {/* Solana Derived Keypair */}
          <div className="flex items-center justify-between p-3.5 bg-secondary border border-border rounded-md w-full">
            <div className="flex items-center gap-3">
              <Image src="/solana/logo.svg" alt="Solana" width={32} height={32} className="h-8 w-8 shrink-0" />
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">Solana Derived Keypair</span>
                  <span
                    className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                    style={{ backgroundColor: 'rgba(20, 241, 149, 0.12)', color: '#14F195' }}
                  >
                    Kalshi
                  </span>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {solana?.address ? `${solana.address.slice(0, 6)}...${solana.address.slice(-4)}` : '---'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-sm font-bold font-mono text-foreground">${solana?.balance?.usdc ?? '0.00'}</span>
                <span className="text-[10px] text-muted-foreground">{solana?.balance?.positions ?? 0} positions</span>
              </div>
              {solana?.deployed && (
                <div className="flex items-center gap-1 px-2 py-1 rounded bg-success/10">
                  <div className="h-1.5 w-1.5 rounded-full bg-success" />
                  <span className="text-[9px] font-bold text-success uppercase">Active</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-foreground">Transaction History</h3>
          <span className="text-xs text-muted-foreground">{transactions.length} transactions</span>
        </div>

        {transactions.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">No transactions yet</div>
        ) : (
          <div className="flex flex-col w-full overflow-hidden rounded-md border border-border">
            {/* Header */}
            <div className="grid grid-cols-6 gap-4 px-4 py-2 text-[10px] text-muted-foreground font-bold uppercase tracking-widest bg-secondary/50 border-b border-border">
              <span>Type</span>
              <span>Chain</span>
              <span className="text-right">Amount</span>
              <span>Status</span>
              <span className="text-right">Time</span>
              <span className="text-right">Tx</span>
            </div>
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="grid grid-cols-6 gap-4 px-4 py-3 text-sm border-b border-border last:border-0 hover:bg-secondary/30 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {tx.type === "deposit" || tx.type === "onramp" ? (
                    <ArrowDownLeft className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5 text-destructive" />
                  )}
                  <span className="text-xs font-medium capitalize">{tx.type}</span>
                </div>
                <span className="text-xs font-mono text-muted-foreground capitalize">{tx.chain}</span>
                <span className={cn(
                  "text-xs font-mono text-right font-semibold",
                  tx.type === "withdrawal" ? "text-destructive" : "text-success"
                )}>
                  {tx.type === "withdrawal" ? "-" : "+"}{formatUsd(tx.amount)}
                </span>
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    tx.status === "completed" ? "bg-success" : "bg-yellow-500"
                  )} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {tx.status}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground text-right">
                  {timeAgo(tx.createdAt)}
                </span>
                <span className="text-right">
                  {tx.status === "completed" && tx.txHash ? (
                    <a
                      href={getExplorerTxUrl(tx.chain, tx.txHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export */}
      <div className="flex flex-col gap-5 p-7 bg-card border border-border rounded-lg">
        <div className="flex items-center justify-between w-full">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-foreground">Export Trade History</span>
            <span className="text-xs text-muted-foreground">Download all your trades as a CSV file</span>
          </div>
          <Button
            variant="secondary"
            className="gap-1.5 h-8 border border-border px-4"
            onClick={handleExportCsv}
          >
            <Download className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Export CSV</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
