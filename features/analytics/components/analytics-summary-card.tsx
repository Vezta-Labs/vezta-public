"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Totals {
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
}

interface SelectedPlatform {
  name: string;
  logo?: string | null;
  tvl?: string | null;
  volume24h?: string | null;
  volume7d?: string | null;
  volume30d?: string | null;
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

interface AnalyticsSummaryCardProps {
  totals: Totals | null;
  platformCount: number;
  selectedPlatform?: SelectedPlatform | null;
}

type GroupKey =
  | "tvl"
  | "volume"
  | "fees"
  | "revenue"
  | "openInterest"
  | "change";

interface MetricRow {
  label: string;
  value: string;
  tone?: "change";
  raw?: number | null;
}

export function AnalyticsSummaryCard({
  totals,
  platformCount,
  selectedPlatform,
}: AnalyticsSummaryCardProps) {
  const [open, setOpen] = useState<Record<GroupKey, boolean>>({
    tvl: false,
    volume: false,
    fees: false,
    revenue: false,
    openInterest: false,
    change: false,
  });

  const toggle = (key: GroupKey) =>
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const source = selectedPlatform ?? totals;

  const headline = pickHeadline(selectedPlatform, totals);

  const src = source as (SelectedPlatform & Totals) | null | undefined;
  const groups: {
    key: GroupKey;
    label: string;
    headline: string;
    rows: MetricRow[];
  }[] = [
    {
      key: "tvl",
      label: "TVL",
      headline: formatUsd(src?.tvl),
      rows: [{ label: "Total Value Locked", value: formatUsd(src?.tvl) }],
    },
    {
      key: "volume",
      label: "Notional Volume",
      headline: formatUsd(src?.volumeAllTime ?? source?.volume30d),
      rows: [
        { label: "Notional Volume (24h)", value: formatUsd(source?.volume24h) },
        { label: "Notional Volume (7d)", value: formatUsd(source?.volume7d) },
        { label: "Notional Volume (30d)", value: formatUsd(source?.volume30d) },
        { label: "Notional Volume (All)", value: formatUsd(src?.volumeAllTime) },
        {
          label: "Weekly Change %",
          value: formatChange(source?.change7d),
          tone: "change",
          raw: source?.change7d,
        },
      ],
    },
    {
      key: "fees",
      label: "Fees",
      headline: formatUsd(source?.fees7d),
      rows: [
        { label: "Fees (24h)", value: formatUsd(source?.fees24h) },
        { label: "Fees (7d)", value: formatUsd(source?.fees7d) },
        { label: "Fees (30d)", value: formatUsd(source?.fees30d) },
      ],
    },
    {
      key: "revenue",
      label: "Revenue",
      headline: formatUsd(source?.revenue7d),
      rows: [
        { label: "Revenue (24h)", value: formatUsd(source?.revenue24h) },
        { label: "Revenue (7d)", value: formatUsd(source?.revenue7d) },
        { label: "Revenue (30d)", value: formatUsd(source?.revenue30d) },
      ],
    },
    {
      key: "openInterest",
      label: "Open Interest",
      headline: formatUsd(source?.openInterest),
      rows: [
        { label: "Open Interest", value: formatUsd(source?.openInterest) },
      ],
    },
    {
      key: "change",
      label: "Weekly Change %",
      headline: formatChange(source?.change7d),
      rows: [
        {
          label: "Daily Change %",
          value: formatChange(source?.change1d),
          tone: "change",
          raw: source?.change1d,
        },
        {
          label: "Weekly Change %",
          value: formatChange(source?.change7d),
          tone: "change",
          raw: source?.change7d,
        },
        {
          label: "Monthly Change %",
          value: formatChange(source?.change30d),
          tone: "change",
          raw: source?.change30d,
        },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-5 rounded-lg bg-card border border-border min-w-[320px] lg:w-[380px] transition-[height] duration-300 ease-out">
      <div className="flex items-center gap-2">
        {selectedPlatform?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={selectedPlatform.logo}
            alt={selectedPlatform.name}
            className="w-6 h-6 rounded-full flex-shrink-0"
          />
        )}
        <div className="min-w-0">
          <h3 className="text-base font-semibold font-display truncate">
            {selectedPlatform?.name ?? "Prediction Markets"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {selectedPlatform
              ? "Protocol metrics"
              : platformCount > 0
                ? `${platformCount} protocols tracked`
                : "Loading…"}
          </p>
        </div>
      </div>

      <div className="rounded-md border border-border/60 bg-primary/5 p-3">
        <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {headline.label}
        </span>
        <div className="mt-1 text-2xl font-bold font-mono text-foreground">
          {headline.value}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
          Key Metrics
        </span>
        {groups.map((group) => {
          const isOpen = open[group.key];
          return (
            <div key={group.key} className="flex flex-col">
              <button
                type="button"
                onClick={() => toggle(group.key)}
                className="flex items-center justify-between py-1.5 text-left hover:text-foreground transition-colors"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                  {group.label}
                </span>
                <span className="text-sm font-bold font-mono">
                  {group.headline}
                </span>
              </button>
              <div
                className={cn(
                  "grid transition-[grid-template-rows] duration-300 ease-out",
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
              >
                <div className="overflow-hidden">
                  <div className="flex flex-col pl-5 pb-1">
                    {group.rows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between py-0.5 text-xs"
                      >
                        <span className="text-muted-foreground">{row.label}</span>
                        <span
                          className={cn(
                            "font-mono",
                            row.tone === "change"
                              ? changeColor(row.raw)
                              : "text-foreground",
                          )}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function pickHeadline(
  platform: SelectedPlatform | null | undefined,
  totals: Totals | null,
): { label: string; value: string } {
  if (platform) {
    if (hasValue(platform.openInterest))
      return { label: "Open Interest", value: formatUsd(platform.openInterest) };
    if (hasValue(platform.tvl))
      return { label: "TVL", value: formatUsd(platform.tvl) };
    if (hasValue(platform.volumeAllTime))
      return {
        label: "Total Volume",
        value: formatUsd(platform.volumeAllTime),
      };
    if (hasValue(platform.volume30d))
      return { label: "Total Volume", value: formatUsd(platform.volume30d) };
    return { label: "Open Interest", value: "—" };
  }
  return { label: "Open Interest", value: formatUsd(totals?.openInterest) };
}

function hasValue(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return false;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return Number.isFinite(num) && num !== 0;
}

function formatUsd(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(num) || num === 0) return "—";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(2)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function formatChange(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function changeColor(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value))
    return "text-muted-foreground";
  if (value > 0) return "text-success";
  if (value < 0) return "text-destructive";
  return "text-muted-foreground";
}
