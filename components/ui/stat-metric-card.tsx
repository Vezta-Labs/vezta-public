import { cn } from "@/lib/utils"

interface StatMetricCardProps {
  label: string
  value: string
  change?: string
  isPositive?: boolean
  className?: string
}

export function StatMetricCard({
  label,
  value,
  change,
  isPositive,
  className,
}: StatMetricCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 p-4 rounded-lg bg-card border border-border",
        className
      )}
    >
      <span className="text-[10px] font-bold text-muted-foreground tracking-[1px] uppercase">
        {label}
      </span>
      <span className={cn(
        "text-[28px] font-bold tracking-[-1px] leading-tight truncate",
        isPositive === true ? "text-success" : isPositive === false ? "text-destructive" : "text-foreground"
      )}>
        {value}
      </span>
      {change && (
        <span className={cn(
          "text-[11px] font-semibold",
          isPositive === true ? "text-success" : isPositive === false ? "text-destructive" : "text-muted-foreground"
        )}>
          {change}
        </span>
      )}
    </div>
  )
}
