"use client"

import { Link2Off, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import Image from "next/image"

export function ErrorWallet() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-5 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto p-6">
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-warning/20">
        <Wallet className="h-3.5 w-3.5 text-warning" />
        <span className="text-[11px] font-bold text-warning tracking-[1px] uppercase">
          Wallet Disconnected
        </span>
      </div>
      
      <Link2Off className="h-12 w-12 text-[#8C8C8C]" />
      
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-xl font-bold text-foreground">Wallet Not Connected</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[340px]">
          Connect your Solana wallet to trade, view your portfolio, and access all terminal features.
        </p>
      </div>

      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1A1A1A] border border-[#262626]">
          <div className="h-7 w-7 rounded-md bg-[#AB9FF2] flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">PH</span>
          </div>
          <span className="text-sm font-semibold text-foreground">Phantom</span>
          <span className="ml-auto text-[10px] font-bold text-primary uppercase tracking-[0.5px]">Recommended</span>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1A1A1A] border border-[#262626]">
          <div className="h-7 w-7 rounded-md bg-[#FC6F2C] flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">SF</span>
          </div>
          <span className="text-sm font-medium text-foreground">Solflare</span>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#1A1A1A] border border-[#262626]">
          <div className="h-7 w-7 rounded-md bg-[#E33E3F] flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">BP</span>
          </div>
          <span className="text-sm font-medium text-foreground">Backpack</span>
        </div>
      </div>

      <Button 
        className="w-full bg-primary text-primary-foreground font-bold py-6 rounded-sm gap-2"
      >
        <Wallet className="h-4 w-4" />
        Connect Wallet
      </Button>

      <p className="text-xs text-[#666666] text-center">
        You can still browse markets without connecting a wallet
      </p>
    </div>
  )
}
