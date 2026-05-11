"use client"

import { MockTerminalBrowser } from "@/components/mock-terminal-browser"

export function FeatureTerminal() {
  return (
    <div className="relative group">
      {/* Glow effect */}
      <div className="absolute -inset-1 bg-primary/5 blur-2xl rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

      {/* Terminal container */}
      <div className="relative aspect-[16/10] w-full rounded-xl border border-border/50 bg-background overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.5)]">
        <div className="absolute inset-0 pointer-events-none">
          <MockTerminalBrowser />
        </div>

        {/* Subtle gradient vignette */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.3)_100%)]" />
      </div>
    </div>
  )
}
