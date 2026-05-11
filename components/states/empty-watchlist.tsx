"use client"

import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"

export function EmptyWatchlist() {
  return (
    <div className="flex flex-col items-center justify-center pt-6 gap-4">
      <Star className="h-12 w-12 text-muted-foreground" />
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-base font-bold text-foreground">Watchlist is Empty</h3>
        <p className="text-xs text-muted-foreground text-center max-w-[280px]">
          Star markets you want to follow
        </p>
      </div>
      <Button size="sm" className="bg-primary text-primary-foreground font-bold px-6 py-5 rounded-sm text-xs">
        Explore Markets
      </Button>
    </div>
  )
}
