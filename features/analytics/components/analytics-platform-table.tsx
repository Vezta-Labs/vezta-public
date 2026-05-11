"use client";

import { useState, useMemo } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import type { AnalyticsPlatformRow } from "./analytics-page";

type SortField =
  | "name"
  | "tvl"
  | "fees7d"
  | "revenue7d"
  | "volume30d"
  | "fees30d"
  | "revenue30d"
  | "volume24h"
  | "fees24h";

type SortDirection = "asc" | "desc";

interface AnalyticsPlatformTableProps {
  platforms: AnalyticsPlatformRow[];
  selectedSlug?: string;
  onSelectSlug?: (slug: string) => void;
}

const DEFAULT_TOP = 20;

export function AnalyticsPlatformTable({
  platforms,
  selectedSlug,
  onSelectSlug,
}: AnalyticsPlatformTableProps) {
  const [sortField, setSortField] = useState<SortField>("volume30d");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [showAll, setShowAll] = useState(false);

  const sorted = useMemo(() => {
    const num = (raw: string | number | null | undefined) => {
      if (raw === null || raw === undefined) return 0;
      const n = typeof raw === "string" ? parseFloat(raw) : raw;
      return isNaN(n) ? 0 : n;
    };

    return [...platforms].sort((a, b) => {
      if (sortField === "name") {
        return sortDirection === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      const av = num(a[sortField]);
      const bv = num(b[sortField]);
      return sortDirection === "asc" ? av - bv : bv - av;
    });
  }, [platforms, sortField, sortDirection]);

  const visible = showAll ? sorted : sorted.slice(0, DEFAULT_TOP);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field)
      return <ChevronsUpDown className="h-4 w-4 opacity-40" />;
    return sortDirection === "asc" ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    );
  };

  type Column = {
    id: SortField | "mcapTvl";
    label: string;
    align?: "left" | "right";
    sortable: boolean;
  };

  const columns: Column[] = [
    { id: "name", label: "Name", align: "left", sortable: true },
    { id: "tvl", label: "TVL", align: "right", sortable: true },
    { id: "fees7d", label: "Fees 7D", align: "right", sortable: true },
    { id: "revenue7d", label: "Revenue 7D", align: "right", sortable: true },
    { id: "mcapTvl", label: "Mcap/TVL", align: "right", sortable: false },
    { id: "volume30d", label: "Volume 30D", align: "right", sortable: true },
    { id: "fees30d", label: "Fees 30D", align: "right", sortable: true },
    { id: "revenue30d", label: "Revenue 30D", align: "right", sortable: true },
    { id: "volume24h", label: "Volume 24H", align: "right", sortable: true },
    { id: "fees24h", label: "Fees 24H", align: "right", sortable: true },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="border border-border rounded-md overflow-x-auto">
        <Table className="min-w-[1200px]">
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead
                  key={col.id}
                  className={cn(
                    col.align === "right" && "text-right",
                    col.id === "name" && "w-[240px]",
                  )}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => handleSort(col.id as SortField)}
                      className={cn(
                        "flex items-center gap-1 font-medium",
                        col.align === "right" && "ml-auto",
                      )}
                    >
                      {col.label}
                      <SortIcon field={col.id as SortField} />
                    </button>
                  ) : (
                    <span
                      className={cn(
                        "flex items-center gap-1 font-medium",
                        col.align === "right" && "ml-auto",
                      )}
                    >
                      {col.label}
                    </span>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((platform, idx) => (
              <TableRow
                key={platform.slug}
                onClick={() => onSelectSlug?.(platform.slug)}
                data-state={selectedSlug === platform.slug ? "selected" : undefined}
                className={cn(
                  "h-[56px]",
                  onSelectSlug && "cursor-pointer hover:bg-muted/40",
                  selectedSlug === platform.slug && "bg-muted/60",
                )}
              >
                <TableCell className="w-[240px] max-w-[240px]">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground font-mono w-5 text-right shrink-0">
                      {idx + 1}
                    </span>
                    {platform.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={platform.logo}
                        alt={platform.name}
                        className="w-6 h-6 rounded-full shrink-0"
                      />
                    )}
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="font-medium text-foreground truncate">
                        {platform.name}
                      </span>
                      {platform.chains && platform.chains.length > 0 && (
                        <span
                          className="text-xs text-muted-foreground truncate"
                          title={platform.chains.join(", ")}
                        >
                          {platform.chains.join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.tvl)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.fees7d)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.revenue7d)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {mcapTvlRatio(platform.mcap, platform.tvl)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.volume30d)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.fees30d)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.revenue30d)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.volume24h)}
                </TableCell>
                <TableCell className="text-right font-mono">
                  {formatUsd(platform.fees24h)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {sorted.length > DEFAULT_TOP && (
        <div className="flex justify-center">
          <button
            onClick={() => setShowAll((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground font-medium px-3 py-1.5 rounded-md border border-border bg-card"
          >
            {showAll
              ? `Show top ${DEFAULT_TOP}`
              : `Show all ${sorted.length} protocols`}
          </button>
        </div>
      )}
    </div>
  );
}

function formatUsd(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (!Number.isFinite(num) || num === 0) return "—";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(2)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function mcapTvlRatio(
  mcap: string | null | undefined,
  tvl: string | null | undefined,
): string {
  if (!mcap || !tvl) return "—";
  const m = parseFloat(mcap);
  const t = parseFloat(tvl);
  if (!Number.isFinite(m) || !Number.isFinite(t) || t === 0) return "—";
  return (m / t).toFixed(2);
}
