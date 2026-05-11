"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface TickFlashProps {
  value?: number;
  children: React.ReactNode;
  resetMs?: number;
  className?: string;
  as?: "span" | "div" | "td";
  showArrow?: boolean;
  flash?: boolean;
}

export function TickFlash({
  children,
  className,
  as: Tag = "span",
  resetMs = 1400,
  showArrow = false,
  flash = false,
}: TickFlashProps) {
  const [tick, setTick] = useState<"up" | "down" | "neutral">("neutral");

  useEffect(() => {
    if (!flash) return;
    let onTimer: ReturnType<typeof setTimeout> | undefined;
    let offTimer: ReturnType<typeof setTimeout> | undefined;
    const schedule = (initial = false) => {
      const wait = (initial ? 0 : 8000) + Math.random() * 7000;
      onTimer = setTimeout(() => {
        setTick(Math.random() < 0.5 ? "up" : "down");
        offTimer = setTimeout(() => {
          setTick("neutral");
          schedule();
        }, resetMs);
      }, wait + (initial ? Math.random() * 6000 : 0));
    };
    schedule(true);
    return () => {
      if (onTimer) clearTimeout(onTimer);
      if (offTimer) clearTimeout(offTimer);
    };
  }, [flash, resetMs]);

  return (
    <Tag
      data-tick={tick}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {showArrow && tick !== "neutral" && (
        <svg
          width="8"
          height="8"
          viewBox="0 0 8 8"
          aria-hidden="true"
          className="shrink-0"
        >
          {tick === "up" ? (
            <path d="M4 1 L7 6 L1 6 Z" fill="currentColor" />
          ) : (
            <path d="M4 7 L1 2 L7 2 Z" fill="currentColor" />
          )}
        </svg>
      )}
      {children}
    </Tag>
  );
}
