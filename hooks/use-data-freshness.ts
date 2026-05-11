"use client";
import { useState, useEffect, useMemo } from "react";

export function useDataFreshness(
  lastUpdated: number,
  staleThresholdMs = 30000
) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    // Keep freshness indicators responsive for sub-minute updates.
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  return useMemo(() => now - lastUpdated > staleThresholdMs, [now, lastUpdated, staleThresholdMs]);
}
