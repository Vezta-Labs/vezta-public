"use client";
import { useState, useEffect } from "react";
import { usePreviousValue } from "./use-previous-value";

export type TickDirection = "up" | "down" | "neutral";

export function useTickDirection(value: number, resetMs = 800) {
  const prev = usePreviousValue(value);
  const [direction, setDirection] = useState<TickDirection>("neutral");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (prev === undefined || prev === value) return;
    setDirection(value > prev ? "up" : "down");
    setTick((t) => t + 1);
    const timer = setTimeout(() => setDirection("neutral"), resetMs);
    return () => clearTimeout(timer);
  }, [value, prev, resetMs]);

  return { direction, tick };
}
