"use client"

import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SettingsLockProps {
  children: React.ReactNode
  isLocked?: boolean
  message?: string
}

export function SettingsLock({
  children,
  isLocked = true,
  message = "Coming Soon",
}: SettingsLockProps) {
  if (!isLocked) return <>{children}</>

  return (
    <div className="relative w-full h-full min-h-[300px]">
      <div className="absolute inset-0 z-10 bg-background/40 backdrop-blur-[8px] flex flex-col items-center justify-center rounded-lg border border-border/50 border-dashed m-1">
        <div className="flex flex-col items-center gap-4 p-6 bg-card/80 border border-border rounded-xl shadow-2xl max-w-[320px]">
          <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
            <Lock className="h-7 w-7 text-primary" />
          </div>
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="text-base font-bold text-foreground">Under Construction</span>
            <span className="text-xs text-muted-foreground leading-relaxed">
              {message || "This section is currently being finalized for production. It will be available in the next platform update."}
            </span>
          </div>
          <Button variant="outline" size="sm" className="mt-2 h-8 text-[11px] font-bold uppercase tracking-wider disabled:opacity-50" disabled>
            Notified on Release
          </Button>
        </div>
      </div>
      <div className="opacity-10 pointer-events-none filter grayscale blur-[1px]">
        {children}
      </div>
    </div>
  )
}
