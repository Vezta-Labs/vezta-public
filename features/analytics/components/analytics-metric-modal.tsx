"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  CHART_METRICS,
  ChartMetricId,
  MAX_CHART_METRICS,
} from "../metrics";

interface AnalyticsMetricModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: ChartMetricId[];
  onChange: (next: ChartMetricId[]) => void;
  availableMetrics?: ChartMetricId[];
}

export function AnalyticsMetricModal({
  open,
  onOpenChange,
  selected,
  onChange,
  availableMetrics,
}: AnalyticsMetricModalProps) {
  const [draft, setDraft] = useState<ChartMetricId[]>(selected);
  const [query, setQuery] = useState("");

  const allowedSet = useMemo(
    () =>
      availableMetrics
        ? new Set<ChartMetricId>(availableMetrics)
        : new Set<ChartMetricId>(CHART_METRICS.map((m) => m.id)),
    [availableMetrics],
  );
  const metricPool = CHART_METRICS.filter((m) => allowedSet.has(m.id));

  // Resync draft from `selected` whenever the modal opens. Radix only fires
  // onOpenChange for user-driven opens (ESC/X/outside-click); when the parent
  // sets `open=true` directly, the in-modal `useState(selected)` initializer
  // would otherwise keep its stale initial value and ship unavailable metrics
  // back to the parent on Done.
  useEffect(() => {
    if (open) setDraft(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const selectedSet = useMemo(() => new Set(draft), [draft]);
  const available = metricPool.filter((m) => !selectedSet.has(m.id));
  const selectedMetrics = metricPool.filter((m) => selectedSet.has(m.id));

  const filteredAvailable = available.filter((m) =>
    m.label.toLowerCase().includes(query.toLowerCase()),
  );

  const toggle = (id: ChartMetricId) => {
    if (selectedSet.has(id)) {
      const next = draft.filter((x) => x !== id);
      if (next.length === 0) return;
      setDraft(next);
    } else {
      if (draft.length >= MAX_CHART_METRICS) return;
      setDraft([...draft, id]);
    }
  };

  const handleDone = () => {
    const allowed = draft.filter((id) => allowedSet.has(id));
    if (allowed.length === 0) return;
    onChange(allowed);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6 gap-4">
        <DialogHeader className="flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-lg font-bold font-display">
            Add metrics to chart
          </DialogTitle>
        </DialogHeader>

        <div className="text-xs text-muted-foreground">
          {draft.length} selected of {MAX_CHART_METRICS}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search metrics"
            className="pl-9 bg-muted/30"
          />
        </div>

        {selectedMetrics.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Selected
            </span>
            <div className="flex flex-wrap gap-2">
              {selectedMetrics.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggle(m.id)}
                  className={cn(
                    "px-3 py-2 text-xs font-semibold rounded-md transition-colors",
                    "bg-primary text-primary-foreground hover:bg-primary/90",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredAvailable.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Available metrics
            </span>
            <div className="flex flex-wrap gap-2">
              {filteredAvailable.map((m) => {
                const disabled = draft.length >= MAX_CHART_METRICS;
                return (
                  <button
                    key={m.id}
                    onClick={() => toggle(m.id)}
                    disabled={disabled}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-border bg-card transition-colors",
                      disabled
                        ? "opacity-40 cursor-not-allowed"
                        : "hover:bg-muted/50",
                    )}
                  >
                    <Plus className="size-3" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <Button
          onClick={handleDone}
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          Done
        </Button>
      </DialogContent>
    </Dialog>
  );
}
