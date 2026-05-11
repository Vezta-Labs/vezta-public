"use client";

import { cn } from "@/lib/utils";

type TimeRange = "7d" | "30d" | "90d" | "1y" | "all";

interface AnalyticsTimeFilterProps {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
  className?: string;
}

export function AnalyticsTimeFilter({ value, onChange, className }: AnalyticsTimeFilterProps) {
  const options: { label: string; value: TimeRange }[] = [
    { label: "7D", value: "7d" },
    { label: "30D", value: "30d" },
    { label: "90D", value: "90d" },
    { label: "1Y", value: "1y" },
    { label: "All", value: "all" },
  ];

  return (
    <div className={cn("flex items-center gap-1 p-1 bg-card rounded-lg border border-border", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
