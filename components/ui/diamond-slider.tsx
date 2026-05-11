"use client"

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const STOPS = [0, 25, 50, 75, 100] as const

function DiamondSlider({
  value,
  onValueChange,
  className,
  disabled,
  ...props
}: Omit<
  React.ComponentProps<typeof SliderPrimitive.Root>,
  "step" | "min" | "max" | "value" | "onValueChange"
> & {
  value: number[]
  onValueChange: (value: number[]) => void
  disabled?: boolean
}) {
  const current = value[0] ?? 0
  const isOnStop = (STOPS as readonly number[]).includes(current)

  return (
    <SliderPrimitive.Root
      data-slot="diamond-slider"
      value={value}
      onValueChange={onValueChange}
      step={1}
      min={0}
      max={100}
      disabled={disabled}
      className={cn(
        "relative flex h-6 w-full touch-none items-center select-none data-[disabled]:opacity-50 cursor-pointer",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="diamond-slider-track"
        className="relative h-px w-full grow bg-[#2A3142]"
      >
        <SliderPrimitive.Range
          data-slot="diamond-slider-range"
          className="absolute h-full bg-white"
        />
      </SliderPrimitive.Track>

      {STOPS.map((stop) => {
        const isActive = stop === current
        const isFilled = stop < current
        return (
          <span
            key={stop}
            aria-hidden
            className="pointer-events-none absolute -translate-x-1/2 flex items-center justify-center"
            style={{ left: `${stop}%` }}
          >
            {isActive ? (
              <svg width="16" height="16" viewBox="0 0 14 14" className="block">
                <path
                  d="M7 0l7 7-7 7-7-7z"
                  fill="var(--color-card)"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </svg>
            ) : isFilled ? (
              <svg width="12" height="12" viewBox="0 0 10 10" className="block">
                <path d="M5 0l5 5-5 5-5-5z" fill="#FFFFFF" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 10 10" className="block">
                <path
                  d="M5 0l5 5-5 5-5-5z"
                  fill="var(--color-card)"
                  stroke="#5A6273"
                  strokeWidth="1"
                />
              </svg>
            )}
          </span>
        )
      })}

      {!isOnStop && (
        <span
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 flex items-center justify-center"
          style={{ left: `${current}%` }}
        >
          <svg width="16" height="16" viewBox="0 0 14 14" className="block">
            <path
              d="M7 0l7 7-7 7-7-7z"
              fill="var(--color-card)"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </svg>
        </span>
      )}

      <SliderPrimitive.Thumb
        data-slot="diamond-slider-thumb"
        aria-label="Order size percentage"
        className="block h-4 w-4 cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-0"
      />
    </SliderPrimitive.Root>
  )
}

export { DiamondSlider }
