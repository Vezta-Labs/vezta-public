"use client"

import { Briefcase } from "lucide-react"
import { Button } from "@/components/ui/button"

export function EmptyNoPositions() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto">
      <Briefcase className="h-12 w-12 text-muted-foreground" />
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-lg font-bold text-foreground">No Active Positions</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[280px]">
          Start trading to see your positions here
        </p>
      </div>
      <Button size="sm" className="bg-primary text-primary-foreground font-bold px-6 py-5 rounded-sm">
        Browse Markets
      </Button>
    </div>
  )
}
