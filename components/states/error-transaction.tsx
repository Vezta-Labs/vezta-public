"use client"

import { Ban, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ErrorTransaction({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-5 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto p-6">
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-destructive/20">
        <Ban className="h-3.5 w-3.5 text-destructive" />
        <span className="text-[11px] font-bold text-destructive tracking-[1px] uppercase">
          Transaction Failed
        </span>
      </div>
      
      <Ban className="h-12 w-12 text-[#8C8C8C]" />
      
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-xl font-bold text-foreground">Transaction Rejected</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[360px]">
          Your transaction to buy 150 YES shares on 'BTC $200K by Dec 2026' failed. Insufficient SOL for gas fees.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 w-full p-4 rounded-lg bg-[#0A0A0A] border border-[#262626]">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Market</span>
          <span className="text-xs font-mono text-foreground">BTC $200K by Dec 2026</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Amount</span>
          <span className="text-xs font-mono text-foreground">$75.00 (150 shares)</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Error</span>
          <span className="text-xs font-mono text-destructive font-bold">Insufficient balance</span>
        </div>
      </div>

      <div className="flex items-center gap-3 w-full">
        <Button 
          className="flex-1 bg-primary text-primary-foreground font-bold py-5 rounded-sm gap-2"
          onClick={onRetry}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
        <Button 
          variant="outline"
          className="flex-1 border-border text-muted-foreground font-bold py-5 rounded-sm"
        >
          Deposit SOL
        </Button>
      </div>

      <div className="px-3 py-1.5 rounded-[4px] bg-[#1A1A1A]">
        <span className="text-[11px] font-mono text-[#666666]">
          TX_ERR: 0x1 (InsufficientFunds) — Sig: 4rQ8...xD2f
        </span>
      </div>
    </div>
  )
}
