export type ChartMetricId =
  | "tvl"
  | "fees"
  | "revenue"
  | "volume"
  | "open-interest";

export interface ChartMetric {
  id: ChartMetricId;
  label: string;
  unit: "usd" | "count";
  color: string;
  chartType: "area" | "bar";
}

export const CHART_METRICS: readonly ChartMetric[] = [
  { id: "tvl", label: "TVL", unit: "usd", color: "#60A5FA", chartType: "area" },
  { id: "fees", label: "Fees", unit: "usd", color: "#F472B6", chartType: "bar" },
  { id: "revenue", label: "Revenue", unit: "usd", color: "#FBBF24", chartType: "bar" },
  { id: "volume", label: "Volume", unit: "usd", color: "#D4FF2B", chartType: "bar" },
  { id: "open-interest", label: "Open Interest", unit: "usd", color: "#22C55E", chartType: "area" },
] as const;

export const MAX_CHART_METRICS = 5;
export const DEFAULT_CHART_METRICS: ChartMetricId[] = [
  "tvl",
  "fees",
  "revenue",
  "volume",
  "open-interest",
];
export const SELECTABLE_IDS: ReadonlySet<ChartMetricId> = new Set(
  CHART_METRICS.map((m) => m.id),
);

/** Stock-like chart series: align with carry-forward when merging uneven timestamps. */
export const LEVEL_CHART_METRICS: ReadonlySet<ChartMetricId> = new Set([
  "tvl",
  "open-interest",
]);

export function getMetric(id: ChartMetricId): ChartMetric {
  const m = CHART_METRICS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown chart metric: ${id}`);
  return m;
}
