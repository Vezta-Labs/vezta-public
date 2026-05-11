"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChartMetricId,
  DEFAULT_CHART_METRICS,
  MAX_CHART_METRICS,
  SELECTABLE_IDS,
} from "../metrics";

function parseFromUrl(raw: string | null): ChartMetricId[] | null {
  if (!raw) return null;
  const parts = raw
    .split(",")
    .map((s) => s.trim() as ChartMetricId)
    .filter((s) => SELECTABLE_IDS.has(s));
  if (parts.length === 0 || parts.length > MAX_CHART_METRICS) return null;
  return Array.from(new Set(parts));
}

export function useChartMetrics() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [metrics, setMetrics] = useState<ChartMetricId[]>(() => {
    return parseFromUrl(searchParams.get("metrics")) ?? DEFAULT_CHART_METRICS;
  });

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("metrics", metrics.join(","));
    router.replace(`?${params.toString()}`, { scroll: false });
    // Only react to local metric changes; ignore router/searchParams identity churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.join(",")]);

  const update = useCallback((next: ChartMetricId[]) => {
    const filtered = next.filter((id) => SELECTABLE_IDS.has(id));
    if (filtered.length === 0) return;
    setMetrics(filtered.slice(0, MAX_CHART_METRICS));
  }, []);

  return { metrics, setMetrics: update };
}
