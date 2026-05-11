"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ChartMetricId } from "../metrics";

export interface ChartMultiResponse {
  slug: string;
  series: Partial<Record<ChartMetricId, [number, number][]>>;
}

interface UseChartMultiArgs {
  slug: string;
  metrics: ChartMetricId[];
  days?: number;
}

export function useChartMulti({ slug, metrics, days }: UseChartMultiArgs) {
  const types = metrics.join(",");
  return useQuery<ChartMultiResponse>({
    queryKey: ["analytics", "chart-multi", slug, types, days ?? "all"],
    queryFn: ({ signal }) =>
      api.get<ChartMultiResponse>("/analytics/chart-multi", {
        params: { slug, types, days },
        signal,
      }),
    enabled: metrics.length > 0,
    staleTime: 5 * 60_000,
  });
}
