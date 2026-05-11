"use client"

interface SignalCounterProps {
  count: number
}

export function SignalCounter({ count }: SignalCounterProps) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex flex-col items-center">
        <span className="font-mono font-bold text-lg text-foreground">{count}</span>
        <span className="text-muted-foreground text-[10px] tracking-widest font-semibold">
          ACTIVE SIGNALS
        </span>
      </div>
      <div className="w-px h-8 bg-border" />
      <div className="flex flex-col items-center">
        <span className="font-mono font-bold text-lg text-foreground">0s</span>
        <span className="text-muted-foreground text-[10px] tracking-widest font-semibold">
          LAST UPDATE
        </span>
      </div>
    </div>
  )
}
