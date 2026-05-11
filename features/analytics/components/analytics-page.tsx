"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnalyticsPlatformTable } from "./analytics-platform-table";
import { AnalyticsChart } from "./analytics-chart";
import { AnalyticsTimeFilter } from "./analytics-time-filter";
import { AnalyticsSummaryCard } from "./analytics-summary-card";
import { useAnalyticsControllerGetOverview } from "@/lib/api/gen/hooks/analyticsController/useAnalyticsControllerGetOverview";
import { TableSkeleton } from "@/components/states/table-skeleton";
import { ErrorConnection } from "@/components/states/error-connection";
import { useChartMetrics } from "../hooks/use-chart-metrics";
import { CHART_METRICS, ChartMetricId } from "../metrics";

const DEFAULT_SLUG = "all";

type TimeRange = "7d" | "30d" | "90d" | "1y" | "all";

interface OverviewTotals {
  volume24h?: string | null;
  volume7d?: string | null;
  volume30d?: string | null;
  volumeAllTime?: string | null;
  tvl?: string | null;
  fees24h?: string | null;
  fees7d?: string | null;
  fees30d?: string | null;
  revenue24h?: string | null;
  revenue7d?: string | null;
  revenue30d?: string | null;
  openInterest?: string | null;
  change1d?: number | null;
  change7d?: number | null;
  change30d?: number | null;
  platformCount?: number;
}

export function AnalyticsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const { metrics, setMetrics } = useChartMetrics();
  const [slug, setSlug] = useState<string>(
    () => searchParams.get("slug") ?? DEFAULT_SLUG,
  );

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug === DEFAULT_SLUG) params.delete("slug");
    else params.set("slug", slug);
    router.replace(`?${params.toString()}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const { data, isLoading, error, refetch } = useAnalyticsControllerGetOverview();
  const overview = data as
    | { totals?: OverviewTotals; platforms?: unknown[] }
    | undefined;

  const platformOptions = useMemo(() => {
    const list = (overview?.platforms ?? []) as Array<{
      slug: string;
      name: string;
      logo?: string | null;
    }>;
    return list.map((p) => ({ slug: p.slug, name: p.name, logo: p.logo }));
  }, [overview?.platforms]);

  const baseTotals = overview?.totals ?? null;
  const totals = useMemo(() => {
    const list = (overview?.platforms ?? []) as AnalyticsPlatformRow[];
    const sum = (vals: Array<string | number | null | undefined>) => {
      let total = 0;
      let any = false;
      for (const v of vals) {
        if (v === null || v === undefined) continue;
        const n = typeof v === "string" ? parseFloat(v) : v;
        if (!Number.isFinite(n)) continue;
        total += n;
        any = true;
      }
      return any ? total.toString() : null;
    };
    const aggTvl = sum(list.map((p) => p.tvl));
    const aggVolumeAll = sum(list.map((p) => p.volumeAllTime));
    const aggOi = sum(list.map((p) => p.openInterest));
    if (!baseTotals && !list.length) return null;
    return {
      ...(baseTotals ?? {}),
      tvl: baseTotals?.tvl ?? aggTvl,
      volumeAllTime: baseTotals?.volumeAllTime ?? aggVolumeAll,
      openInterest: baseTotals?.openInterest ?? aggOi,
    } as OverviewTotals;
  }, [baseTotals, overview?.platforms]);
  const platformCount = totals?.platformCount ?? platformOptions.length;

  const selectedPlatform = useMemo(() => {
    if (slug === "all") return null;
    const list = (overview?.platforms ?? []) as AnalyticsPlatformRow[];
    return list.find((p) => p.slug === slug) ?? null;
  }, [slug, overview?.platforms]);

  const availableMetrics = useMemo<ChartMetricId[]>(() => {
    if (!selectedPlatform) return CHART_METRICS.map((m) => m.id);
    const has = (...vals: Array<string | number | null | undefined>) =>
      vals.some((v) => {
        if (v === null || v === undefined) return false;
        const n = typeof v === "string" ? parseFloat(v) : v;
        return Number.isFinite(n) && n !== 0;
      });
    return CHART_METRICS.filter(({ id }) => {
      switch (id) {
        case "tvl":
          return has(selectedPlatform.tvl);
        case "volume":
          return has(
            selectedPlatform.volume24h,
            selectedPlatform.volume7d,
            selectedPlatform.volume30d,
            selectedPlatform.volumeAllTime,
          );
        case "fees":
          return has(
            selectedPlatform.fees24h,
            selectedPlatform.fees7d,
            selectedPlatform.fees30d,
          );
        case "revenue":
          return has(
            selectedPlatform.revenue24h,
            selectedPlatform.revenue7d,
            selectedPlatform.revenue30d,
          );
        case "open-interest":
          return has(selectedPlatform.openInterest);
        default:
          return true;
      }
    }).map((m) => m.id);
  }, [selectedPlatform]);

  useEffect(() => {
    const allowed = new Set(availableMetrics);
    const filtered = metrics.filter((id) => allowed.has(id));
    if (filtered.length !== metrics.length) {
      setMetrics(filtered.length > 0 ? filtered : availableMetrics.slice(0, 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableMetrics.join(",")]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <ErrorConnection onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 flex flex-col bg-background min-h-0">
      <div className="px-4 sm:px-6 lg:px-8 py-4 lg:py-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-display">Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Prediction market analytics across all platforms
            </p>
          </div>
          <AnalyticsTimeFilter
            value={timeRange}
            onChange={setTimeRange}
            className="hidden sm:flex"
          />
        </div>

        <div className="flex flex-col lg:flex-row gap-4 items-stretch">
          <AnalyticsSummaryCard
            totals={totals}
            platformCount={platformCount}
            selectedPlatform={selectedPlatform}
          />
          <div className="flex-1 min-w-0 flex">
            <AnalyticsChart
              metrics={metrics}
              timeRange={timeRange}
              onMetricsChange={setMetrics}
              onTimeRangeChange={setTimeRange}
              platforms={platformOptions}
              slug={slug}
              onSlugChange={setSlug}
              availableMetrics={availableMetrics}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold font-display">
              Market Rankings
            </h2>
            {platformCount > 0 && (
              <span className="text-muted-foreground text-sm">
                {platformCount} prediction market platforms
              </span>
            )}
          </div>

          {isLoading || !overview?.platforms ? (
            <TableSkeleton
              rows={10}
              columns={[
                { label: "Platform", width: "200px", align: "left" },
                { label: "TVL", width: "110px", align: "right" },
                { label: "Fees 7D", width: "110px", align: "right" },
                { label: "Revenue 7D", width: "110px", align: "right" },
                { label: "Mcap/TVL", width: "100px", align: "right" },
                { label: "Volume 30D", width: "120px", align: "right" },
                { label: "Fees 30D", width: "110px", align: "right" },
                { label: "Revenue 30D", width: "110px", align: "right" },
                { label: "Volume 24H", width: "120px", align: "right" },
                { label: "Fees 24H", width: "100px", align: "right" },
              ]}
            />
          ) : (
            <AnalyticsPlatformTable
              platforms={overview.platforms as AnalyticsPlatformRow[]}
              selectedSlug={slug}
              onSelectSlug={setSlug}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Re-declared here so the page doesn't import from the table (avoids a cycle)
// and the cast above is type-safe.
export interface AnalyticsPlatformRow {
  slug: string;
  defillamaId?: number;
  name: string;
  logo?: string | null;
  category?: string;
  chains?: string[] | null;
  tvl?: string | null;
  mcap?: string | null;
  volume24h?: string | null;
  volume7d?: string | null;
  volume30d?: string | null;
  volume1y?: string | null;
  volumeAllTime?: string | null;
  fees24h?: string | null;
  fees7d?: string | null;
  fees30d?: string | null;
  revenue24h?: string | null;
  revenue7d?: string | null;
  revenue30d?: string | null;
  openInterest?: string | null;
  change1d?: number | null;
  change7d?: number | null;
  change30d?: number | null;
}
