"use client"

import { Unplug, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ErrorConnection({ onRetry, title, message }: { onRetry?: () => void, title?: string, message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-5 bg-card border border-border rounded-lg max-w-[400px] w-full mx-auto p-6">
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-destructive/20">
        <Unplug className="h-3.5 w-3.5 text-destructive" />
        <span className="text-[11px] font-bold text-destructive tracking-[1px] uppercase">
          Connection Error
        </span>
      </div>
      
      <Unplug className="h-12 w-12 text-[#8C8C8C]" />
      
      <div className="flex flex-col items-center gap-2">
        <h3 className="text-xl font-bold text-foreground">{title || "Connection Failed"}</h3>
        <p className="text-sm text-muted-foreground text-center max-w-[340px]">
          {message || "Unable to connect to the network. Please check your internet connection or try again later."}
        </p>
      </div>

      {onRetry && (
        <div className="flex items-center gap-3 w-full">
          <Button 
            className="flex-1 bg-primary text-primary-foreground font-bold py-5 rounded-sm gap-2"
            onClick={onRetry}
          >
            <RotateCw className="h-3.5 w-3.5" />
            Retry Connection
          </Button>
        </div>
      )}
    </div>
  )
}
