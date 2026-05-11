"use client";
import NumberFlow, { type Format } from "@number-flow/react";
import { TickFlash } from "./tick-flash";
import { cn } from "@/lib/utils";

interface AnimatedNumberProps {
  value: number;
  /** Optional phantom value used only to trigger the flash animation (displayed value stays unchanged) */
  triggerValue?: number;
  format?: Format;
  className?: string;
  flashClassName?: string;
  trend?: -1 | 0 | 1;
}

export function AnimatedNumber({
  value,
  triggerValue,
  format,
  className,
  flashClassName,
  trend = 1,
}: AnimatedNumberProps) {
  return (
    <TickFlash value={triggerValue ?? value} className={flashClassName}>
      <NumberFlow
        value={value}
        format={format}
        locales="en-US"
        className={cn("font-mono", className)}
        trend={trend}
      />
    </TickFlash>
  );
}
