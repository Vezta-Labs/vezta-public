import type { ChartMetricId } from "../metrics";
import { LEVEL_CHART_METRICS } from "../metrics";

function utcDayStart(tsSec: number): number {
  return Math.floor(tsSec / 86400) * 86400;
}

export function formatChartDateShort(tsSec: number): string {
  return new Date(tsSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatChartDateFull(tsSec: number): string {
  return new Date(tsSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export type AlignedChartRow = {
  timestamp: number;
  /** Unique string key for categorical (bar) axis – stringified timestamp */
  tsKey: string;
  date: string;
  fullDate: string;
} & Partial<Record<ChartMetricId, number>>;

/**
 * Merge uneven timestamps across metrics (e.g. TVL vs day-bucket volume) onto one
 * timeline: level metrics (TVL, OI) use carry-forward; flow metrics use the value for
 * their UTC calendar day at every row on that day so tooltips match visible lines.
 */
export function buildAlignedChartRows(
  seriesById: Partial<Record<ChartMetricId, [number, number][]>>,
  metricIds: ChartMetricId[],
): AlignedChartRow[] {
  const tsSet = new Set<number>();
  for (const id of metricIds) {
    for (const [ts] of seriesById[id] ?? []) {
      tsSet.add(ts);
    }
  }
  if (tsSet.size === 0) return [];

  const sortedTs = [...tsSet].sort((a, b) => a - b);

  const flowDayTotals: Partial<Record<ChartMetricId, Map<number, number>>> = {};
  for (const id of metricIds) {
    if (LEVEL_CHART_METRICS.has(id)) continue;
    const perDay = new Map<number, number>();
    for (const [ts, val] of seriesById[id] ?? []) {
      const day = utcDayStart(ts);
      perDay.set(day, (perDay.get(day) ?? 0) + val);
    }
    flowDayTotals[id] = perDay;
  }

  const sortedLevel: Partial<Record<ChartMetricId, [number, number][]>> = {};
  for (const id of metricIds) {
    if (!LEVEL_CHART_METRICS.has(id)) continue;
    sortedLevel[id] = [...(seriesById[id] ?? [])].sort((x, y) => x[0] - y[0]);
  }

  const ptr: Partial<Record<ChartMetricId, number>> = {};
  const last: Partial<Record<ChartMetricId, number>> = {};
  for (const id of metricIds) {
    if (LEVEL_CHART_METRICS.has(id)) ptr[id] = 0;
  }

  return sortedTs.map((ts) => {
    const row: AlignedChartRow = {
      timestamp: ts,
      tsKey: String(ts),
      date: formatChartDateShort(ts),
      fullDate: formatChartDateFull(ts),
    };

    const day = utcDayStart(ts);

    for (const id of metricIds) {
      if (LEVEL_CHART_METRICS.has(id)) {
        const arr = sortedLevel[id] ?? [];
        let p = ptr[id] ?? 0;
        while (p < arr.length && arr[p]![0] <= ts) {
          last[id] = arr[p]![1];
          p++;
        }
        ptr[id] = p;
        if (last[id] !== undefined) {
          row[id] = Math.max(0, last[id]!);
        }
      } else {
        const v = flowDayTotals[id]?.get(day);
        if (v !== undefined) {
          row[id] = Math.max(0, v);
        }
      }
    }

    return row;
  });
}
