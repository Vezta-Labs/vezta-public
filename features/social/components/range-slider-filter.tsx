"use client"

import { Slider } from "@/components/ui/slider"

interface RangeSliderFilterProps {
  label: string
  min: number
  max: number
  value: [number, number]
  onChange: (value: [number, number]) => void
  formatValue?: (val: number) => string
  step?: number
}

export function RangeSliderFilter({
  label,
  min,
  max,
  value,
  onChange,
  formatValue = (v) => String(v),
  step = 1,
}: RangeSliderFilterProps) {
  return (
    <div className="space-y-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Slider
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(v) => onChange(v as [number, number])}
        className="w-full"
      />
      <div className="flex items-center justify-between gap-4">
        <div className="px-3 py-1.5 rounded-md border border-border bg-secondary text-sm text-muted-foreground min-w-[60px] text-center">
          {formatValue(value[0])}
        </div>
        <div className="px-3 py-1.5 rounded-md border border-border bg-secondary text-sm text-muted-foreground min-w-[60px] text-center">
          {formatValue(value[1])}
        </div>
      </div>
    </div>
  )
}
