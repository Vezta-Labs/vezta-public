import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnalyticsMetricModal } from "./analytics-metric-modal";
import { CHART_METRICS, ChartMetricId, MAX_CHART_METRICS } from "../metrics";

const INITIAL_METRICS: ChartMetricId[] = ["volume"];

function Harness({ onChange }: { onChange?: (next: ChartMetricId[]) => void }) {
  const [selected, setSelected] = useState<ChartMetricId[]>(INITIAL_METRICS);
  return (
    <AnalyticsMetricModal
      open
      onOpenChange={() => {}}
      selected={selected}
      onChange={(next) => {
        setSelected(next);
        onChange?.(next);
      }}
    />
  );
}

describe("AnalyticsMetricModal", () => {
  it("renders all available metrics plus the default selected one", () => {
    render(<Harness />);
    for (const m of CHART_METRICS) {
      expect(screen.getAllByText(m.label).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByText(`1 selected of ${MAX_CHART_METRICS}`),
    ).toBeInTheDocument();
  });

  it("lets the user add every selectable metric", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    for (const m of CHART_METRICS) {
      if (INITIAL_METRICS.includes(m.id)) continue;
      await user.click(screen.getByRole("button", { name: new RegExp(m.label) }));
    }

    expect(
      screen.getByText(
        `${CHART_METRICS.length} selected of ${MAX_CHART_METRICS}`,
      ),
    ).toBeInTheDocument();
  });

  it("emits the new selection when Done is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /^Fees$/ }));
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(onChange).toHaveBeenCalledWith(
      expect.arrayContaining(["volume", "fees"]),
    );
  });

  it("prevents removing the last selected metric", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);

    // Default is one selected ("Volume"); clicking it should NOT remove it (keep at least 1).
    await user.click(screen.getByRole("button", { name: /^Volume$/ }));
    expect(
      screen.getByText(`1 selected of ${MAX_CHART_METRICS}`),
    ).toBeInTheDocument();
  });
});
