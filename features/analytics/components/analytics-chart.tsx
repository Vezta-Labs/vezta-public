"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Layers, LineChart, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useChartMulti } from "../hooks/use-chart-multi";
import {
  buildAlignedChartRows,
  formatChartDateShort,
  formatChartDateFull,
} from "../lib/align-multi-metric-series";
import {
  ChartMetric,
  ChartMetricId,
  getMetric,
  LEVEL_CHART_METRICS,
} from "../metrics";
import { AnalyticsMetricModal } from "./analytics-metric-modal";
import { AnalyticsTimeFilter } from "./analytics-time-filter";

type TimeRange = "7d" | "30d" | "90d" | "1y" | "all";

interface PlatformOption {
  slug: string;
  name: string;
  logo?: string | null;
}

interface AnalyticsChartProps {
  metrics: ChartMetricId[];
  timeRange: TimeRange;
  onMetricsChange: (metrics: ChartMetricId[]) => void;
  onTimeRangeChange: (range: TimeRange) => void;
  platforms: PlatformOption[];
  slug: string;
  onSlugChange: (slug: string) => void;
  availableMetrics?: ChartMetricId[];
}

function formatUsd(value: number): string {
  if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

function formatCount(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
  return value.toFixed(0);
}

function formatValue(metric: ChartMetric, value: number): string {
  return metric.unit === "usd" ? formatUsd(value) : formatCount(value);
}

export function AnalyticsChart({
  metrics,
  timeRange,
  onMetricsChange,
  onTimeRangeChange,
  platforms,
  slug,
  onSlugChange,
  availableMetrics,
}: AnalyticsChartProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [hoveredMetric, setHoveredMetric] = useState<ChartMetricId | null>(null);
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimer = useRef<ReturnType<typeof setTimeout>>(null);

  const switchChartType = useCallback((type: "area" | "bar") => {
    if (type === chartType) return;
    setIsTransitioning(true);
    setChartType(type);
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    transitionTimer.current = setTimeout(() => setIsTransitioning(false), 150);
  }, [chartType]);

  useEffect(() => {
    return () => {
      if (transitionTimer.current) clearTimeout(transitionTimer.current);
    };
  }, []);

  const days = useMemo(() => {
    switch (timeRange) {
      case "7d":
        return 7;
      case "30d":
        return 30;
      case "90d":
        return 90;
      case "1y":
        return 365;
      case "all":
        return undefined;
    }
  }, [timeRange]);

  const { data, isLoading } = useChartMulti({ slug, metrics, days });

  const rawData = useMemo(() => {
    if (!data?.series) return [];
    return buildAlignedChartRows(data.series, metrics);
  }, [data, metrics]);

  // Line mode: render all backend points (no downsample) on visible Areas.
  const formattedData = rawData;

  // Separate, heavily downsampled dataset for invisible hit-detection lines.
  // Hover dim/highlight only needs ~300 segments to feel responsive — running
  // hit-test across full data (thousands of segments × N metrics) was the
  // main source of lag. The visual Areas still use all data.
  const hitLineData = useMemo(() => {
    const MAX = 300;
    if (rawData.length <= MAX) return rawData;
    const stride = Math.ceil(rawData.length / MAX);
    const sampled: typeof rawData = [];
    for (let i = 0; i < rawData.length; i += stride) sampled.push(rawData[i]);
    if (sampled[sampled.length - 1] !== rawData[rawData.length - 1]) {
      sampled.push(rawData[rawData.length - 1]);
    }
    return sampled;
  }, [rawData]);

  // Bar mode: bucket rawData into ≤MAX_BARS groups. Short ranges (≤90 days)
  // get one bar per day; long ranges (1Y/All) get larger buckets so the chart
  // doesn't render thousands of SVG rects. Flow metrics SUM across the bucket;
  // level metrics (TVL/OI) take the last value in the bucket.
  const dailyData = useMemo(() => {
    if (rawData.length === 0) return [];
    const byDay = new Map<number, (typeof rawData)[number]>();
    for (const row of rawData) {
      if (typeof row.timestamp !== "number") continue;
      const day = Math.floor(row.timestamp / 86400) * 86400;
      byDay.set(day, { ...row, timestamp: day, tsKey: String(day) });
    }
    const days = [...byDay.values()].sort((a, b) => a.timestamp - b.timestamp);

    const MAX_BARS = 90;
    if (days.length <= MAX_BARS) return days;

    const bucketSize = Math.ceil(days.length / MAX_BARS);
    const buckets: typeof days = [];
    for (let i = 0; i < days.length; i += bucketSize) {
      const chunk = days.slice(i, i + bucketSize);
      const last = chunk[chunk.length - 1];
      const aggregated: (typeof days)[number] = {
        timestamp: last.timestamp,
        tsKey: last.tsKey,
        date: last.date,
        fullDate: last.fullDate,
      };
      for (const id of metrics) {
        if (LEVEL_CHART_METRICS.has(id)) {
          if (typeof last[id] === "number") aggregated[id] = last[id];
        } else {
          let sum = 0;
          let hasValue = false;
          for (const row of chunk) {
            const v = row[id];
            if (typeof v === "number" && Number.isFinite(v)) {
              sum += v;
              hasValue = true;
            }
          }
          if (hasValue) aggregated[id] = sum;
        }
      }
      buckets.push(aggregated);
    }
    return buckets;
  }, [rawData, metrics]);

  const hasLeft = metrics.length > 0;

  return (
    <div className="analytics-chart-root flex flex-col gap-4 p-4 rounded-lg bg-card border border-border w-full min-h-[420px] lg:h-full transition-[height] duration-300 ease-out [&_*:focus]:outline-none [&_*:focus-visible]:outline-none [&_.recharts-area-area]:transition-[fill-opacity,opacity,fill] [&_.recharts-area-area]:duration-500 [&_.recharts-area-area]:[transition-timing-function:cubic-bezier(0.4,0,0.2,1)] [&_.recharts-area-curve]:transition-[stroke-opacity,stroke-width,stroke] [&_.recharts-area-curve]:duration-500 [&_.recharts-area-curve]:[transition-timing-function:cubic-bezier(0.4,0,0.2,1)] [&_.recharts-bar-rectangle]:transition-[fill-opacity,fill] [&_.recharts-bar-rectangle]:duration-500 [&_.recharts-bar-rectangle]:[transition-timing-function:cubic-bezier(0.4,0,0.2,1)] [&_.recharts-line-curve]:transition-[stroke-opacity,stroke] [&_.recharts-line-curve]:duration-500 [&_.recharts-line-curve]:[transition-timing-function:cubic-bezier(0.4,0,0.2,1)] [&_stop]:transition-[stop-opacity,stop-color] [&_stop]:duration-500 [&_stop]:[transition-timing-function:cubic-bezier(0.4,0,0.2,1)]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={slug} onValueChange={onSlugChange}>
            <SelectTrigger
              size="sm"
              className="h-8 text-[11px] font-semibold bg-muted/40 border-border"
            >
              <SelectValue placeholder="Select platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  All markets
                </span>
              </SelectItem>
              {platforms.map((p) => (
                <SelectItem key={p.slug} value={p.slug}>
                  <span className="flex items-center gap-2">
                    {p.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.logo}
                        alt={p.name}
                        className="w-4 h-4 rounded-full"
                      />
                    )}
                    {p.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {metrics.map((id) => {
            const m = getMetric(id);
            const isHovered = hoveredMetric === id;
            const isDimmed = hoveredMetric !== null && !isHovered;
            return (
              <span
                key={id}
                onMouseEnter={() => setHoveredMetric(id)}
                onMouseLeave={() => setHoveredMetric(null)}
                className={`flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-semibold rounded-md bg-muted/40 border border-border cursor-pointer transition-opacity duration-200 ${
                  isDimmed ? "opacity-40" : "opacity-100"
                } ${isHovered ? "border-foreground/40" : ""}`}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                {m.label}
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center h-8 rounded-md border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => switchChartType("area")}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
                chartType === "area"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={chartType === "area"}
            >
              <LineChart className="size-3.5" />
              Line
            </button>
            <button
              type="button"
              onClick={() => switchChartType("bar")}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-sm transition-colors ${
                chartType === "bar"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={chartType === "bar"}
            >
              <BarChart3 className="size-3.5" />
              Bar
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setModalOpen(true)}
            className="h-8 gap-1.5 text-[11px] font-semibold"
          >
            <Plus className="size-3.5" />
            Add metrics to chart
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-[320px] w-full transition-[height] duration-300 ease-out">
        {isLoading || isTransitioning ? (
          chartType === "bar" ? (
            <div className="flex items-end gap-[6px] h-full w-full px-4 pb-6 pt-4">
              {[62,38,75,45,58,30,70,50,65,35,72,42,55,48,68,40,60,33,74,46,52,37,66,44].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm bg-muted/60 animate-pulse"
                  style={{
                    height: `${h}%`,
                    animationDelay: `${i * 50}ms`,
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="relative h-full w-full px-4 pb-6 pt-4 overflow-hidden">
              <svg
                viewBox="0 0 800 300"
                preserveAspectRatio="none"
                className="w-full h-full animate-pulse"
              >
                <path
                  d="M0,220 C30,210 60,180 100,175 C140,170 170,190 210,160 C250,130 280,145 320,120 C360,95 400,110 440,80 C480,50 520,70 560,90 C600,110 640,60 680,45 C720,30 760,50 800,40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-muted/60"
                />
                <path
                  d="M0,220 C30,210 60,180 100,175 C140,170 170,190 210,160 C250,130 280,145 320,120 C360,95 400,110 440,80 C480,50 520,70 560,90 C600,110 640,60 680,45 C720,30 760,50 800,40 L800,300 L0,300 Z"
                  fill="currentColor"
                  className="text-muted/20"
                />
              </svg>
            </div>
          )
        ) : formattedData.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            No chart data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartType === "bar" ? dailyData : formattedData}
              barCategoryGap="20%"
              barGap={2}
              onMouseLeave={() => setHoveredMetric(null)}
            >
              <defs>
                {metrics.map((id) => {
                  const m = getMetric(id);
                  const isHovered = hoveredMetric === id;
                  const isDimmed = hoveredMetric !== null && !isHovered;
                  const topOpacity = isHovered ? 0.8 : isDimmed ? 0.1 : 0.5;
                  const bottomOpacity = isHovered ? 0.05 : 0;
                  return (
                    <linearGradient
                      key={id}
                      id={`gradient-${id}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor={m.color} stopOpacity={topOpacity} />
                      <stop offset="95%" stopColor={m.color} stopOpacity={bottomOpacity} />
                    </linearGradient>
                  );
                })}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey={chartType === "bar" ? "tsKey" : "timestamp"}
                type={chartType === "bar" ? "category" : "number"}
                {...(chartType === "bar" ? {} : { domain: ["dataMin", "dataMax"] as const })}
                tickFormatter={(v: string | number) =>
                  formatChartDateShort(
                    typeof v === "number" ? v : Number(v),
                  )
                }
                tick={{ fontSize: 12, fill: "#71717a" }}
                axisLine={{ stroke: "#27272a" }}
                tickLine={{ stroke: "#27272a" }}
                minTickGap={50}
                interval="preserveStartEnd"
              />
              {hasLeft && (
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  scale="sqrt"
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={{ stroke: "#27272a" }}
                  tickLine={{ stroke: "#27272a" }}
                  tickFormatter={formatUsd}
                  width={56}
                  domain={[0, "auto"]}
                  allowDataOverflow
                />
              )}
              <Tooltip
                cursor={{ stroke: "#71717a", strokeDasharray: "3 3" }}
                wrapperStyle={{
                  outline: "none",
                  pointerEvents: "none",
                  zIndex: 10,
                  transition: "transform 150ms ease-out",
                }}
                isAnimationActive={false}
                offset={16}
                allowEscapeViewBox={{ x: false, y: true }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload as
                    | ({
                        fullDate?: string;
                        timestamp?: number;
                      } & Partial<Record<ChartMetricId, number>>)
                    | undefined;
                  if (!row) return null;
                  const fullDate =
                    typeof row.fullDate === "string"
                      ? row.fullDate
                      : typeof row.timestamp === "number"
                        ? formatChartDateFull(row.timestamp)
                        : "";
                  return (
                    <div className="rounded-lg border border-border bg-background p-3 shadow-lg flex flex-col gap-1">
                      <p className="text-xs text-muted-foreground">{fullDate}</p>
                      {metrics.map((id) => {
                        const raw = row[id];
                        const num =
                          typeof raw === "number" && Number.isFinite(raw)
                            ? raw
                            : typeof raw === "string"
                              ? parseFloat(raw)
                              : NaN;
                        const m = getMetric(id);
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between gap-4"
                          >
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <span
                                className="size-2 rounded-full"
                                style={{ backgroundColor: m.color }}
                              />
                              {m.label}
                            </span>
                            <span className="text-sm font-bold font-mono">
                              {Number.isFinite(num)
                                ? formatValue(m, num)
                                : "—"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                }}
              />
              {metrics.map((id) => {
                const m = getMetric(id);
                const isHovered = hoveredMetric === id;
                const isDimmed = hoveredMetric !== null && !isHovered;
                if (chartType === "bar") {
                  return (
                    <Bar
                      key={id}
                      dataKey={id}
                      yAxisId="left"
                      fill={m.color}
                      radius={[2, 2, 0, 0]}
                      isAnimationActive={true}
                      animationDuration={500}
                      animationEasing="ease-out"
                      onMouseEnter={() => setHoveredMetric(id)}
                      onMouseLeave={() => setHoveredMetric(null)}
                      style={{
                        fillOpacity: isDimmed ? 0.15 : isHovered ? 1 : 0.75,
                      }}
                    />
                  );
                }
                return (
                  <Area
                    key={id}
                    type="monotone"
                    dataKey={id}
                    yAxisId="left"
                    stroke={m.color}
                    fill={`url(#gradient-${id})`}
                    activeDot={false}
                    connectNulls
                    isAnimationActive={true}
                    animationDuration={500}
                    animationEasing="ease-out"
                    style={{
                      pointerEvents: "none",
                      strokeOpacity: isDimmed ? 0.25 : 1,
                      fillOpacity: isDimmed ? 0.4 : isHovered ? 1 : 0.85,
                      strokeWidth: isHovered ? 2 : 1.25,
                    }}
                  />
                );
              })}
              {chartType === "area" &&
                metrics.map((id) => (
                  <Line
                    key={`hit-${id}`}
                    type="monotone"
                    dataKey={id}
                    data={hitLineData}
                    yAxisId="left"
                    stroke="transparent"
                    strokeWidth={14}
                    dot={false}
                    activeDot={false}
                    connectNulls
                    isAnimationActive={false}
                    onMouseEnter={() => setHoveredMetric(id)}
                    onMouseLeave={() => setHoveredMetric(null)}
                    style={{ pointerEvents: "stroke", cursor: "pointer" }}
                  />
                ))}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <AnalyticsTimeFilter
        value={timeRange}
        onChange={onTimeRangeChange}
        className="sm:hidden self-start"
      />

      <AnalyticsMetricModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        selected={metrics}
        onChange={onMetricsChange}
        availableMetrics={availableMetrics}
      />
    </div>
  );
}
