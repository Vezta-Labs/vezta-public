"use client";
import { useState, useEffect } from "react";

export function useSimulatedUpdates<T extends Record<string, number>>(
  initialData: T,
  fields: (keyof T)[],
  intervalMs = 2000,
  maxDeltaPercent = 3
): T {
  const [data, setData] = useState(initialData);

  useEffect(() => {
    const interval = setInterval(() => {
      setData((prev) => {
        const next = { ...prev };
        const fieldsToUpdate = fields
          .sort(() => Math.random() - 0.5)
          .slice(0, Math.ceil(Math.random() * 2));

        for (const field of fieldsToUpdate) {
          const current = prev[field] as number;
          const delta =
            current *
            ((Math.random() * maxDeltaPercent) / 100) *
            (Math.random() > 0.5 ? 1 : -1);
          (next as Record<string, number>)[field as string] = +(
            current + delta
          ).toFixed(4);
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(interval);
  }, [fields, intervalMs, maxDeltaPercent]);

  return data;
}
