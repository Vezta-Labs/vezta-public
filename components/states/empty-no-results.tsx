"use client"

import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"

export function EmptyNoResults() {
  return (
    <div className="flex flex-col items-center justify-center py-16 mt-24 gap-4 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto">
      <Search className="h-12 w-12 text-muted-foreground" />
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-lg font-bold text-foreground">No Markets Found</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[280px]">
          Try adjusting your filters or search terms
        </p>
      </div>
      <Button variant="outline" size="sm" className="border-border text-foreground font-bold px-6 py-5 rounded-sm">
        Clear Filters
      </Button>
    </div>
  )
}
