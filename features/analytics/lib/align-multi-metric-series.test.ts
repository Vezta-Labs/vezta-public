import { describe, expect, it } from "vitest";
import { buildAlignedChartRows } from "./align-multi-metric-series";

describe("buildAlignedChartRows", () => {
  it("carry-forwards level metrics and applies daily flow values across intraday timestamps", () => {
    const day = 86_400 * 1000;
    const rows = buildAlignedChartRows(
      {
        tvl: [
          [day + 100, 400],
          [day + 105, 410],
        ],
        volume: [[day + 104, 50]],
      },
      ["tvl", "volume"],
    );

    expect(rows).toHaveLength(3);

    expect(rows[0]).toMatchObject({
      timestamp: day + 100,
      tvl: 400,
      volume: 50,
    });

    expect(rows[1]).toMatchObject({
      timestamp: day + 104,
      tvl: 400,
      volume: 50,
    });

    expect(rows[2]).toMatchObject({
      timestamp: day + 105,
      tvl: 410,
      volume: 50,
    });
  });

  it("includes open-interest with the same carry-forward behavior as TVL", () => {
    const day = 86_400 * 2000;
    const rows = buildAlignedChartRows(
      {
        "open-interest": [
          [day + 1000, 1e9],
          [day + 1100, 1.1e9],
        ],
        volume: [[day + 1050, 99]],
      },
      ["open-interest", "volume"],
    );

    expect(rows.find((r) => r.timestamp === day + 1050)).toMatchObject({
      "open-interest": 1e9,
      volume: 99,
    });
  });
});
