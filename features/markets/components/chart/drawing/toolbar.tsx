"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import {
  MousePointer2, Crosshair, TrendingUp, Minus, MoveVertical, Plus,
  Trash2, Eye, EyeOff, Lock, Unlock, Magnet, Pencil, Check,
  Slash, MoveHorizontal, ArrowRightLeft, CornerDownRight,
  GitBranch, Activity, Maximize2, Timer, Fan, Triangle, Circle,
  Grid3X3, Box, RectangleHorizontal, Type, Ruler, BarChart2,
  Bookmark, MessageSquare, Tag, ArrowUp, ArrowDown, Flag,
  Target, TrendingDown, Spline, Hexagon, Hash,
  Layers, Waves, Sparkles, Zap, ScanLine, GitCommitHorizontal,
  LayoutGrid, Gem,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { TOOL_GROUPS, type ToolDef, type ToolGroup } from "./types"
import { useDrawingStore } from "./store"

const ICON_MAP: Record<string, LucideIcon> = {
  "trend-line": TrendingUp,
  "ray": Slash,
  "info-line": GitCommitHorizontal,
  "extended-line": ArrowRightLeft,
  "trend-angle": CornerDownRight,
  "horizontal-line": Minus,
  "horizontal-ray": MoveHorizontal,
  "vertical-line": MoveVertical,
  "cross-line": Plus,
  "parallel-channel": Layers,
  "regression-trend": TrendingDown,
  "flat-top-bottom": Minus,
  "disjoint-channel": GitBranch,
  "andrews-pitchfork": Fan,
  "schiff-pitchfork": Fan,
  "modified-schiff-pitchfork": Fan,
  "inside-pitchfork": Fan,
  "fib-retracement": Activity,
  "fib-extension": Maximize2,
  "fib-channel": Waves,
  "fib-time-zone": Timer,
  "fib-speed-fan": Fan,
  "fib-time-extension": Zap,
  "fib-circles": Circle,
  "fib-spiral": Sparkles,
  "fib-arcs": Sparkles,
  "fib-wedge": Triangle,
  "pitchfan": Fan,
  "gann-box": Grid3X3,
  "gann-fan": Fan,
  "gann-square-fixed": Box,
  "gann-square": Box,
  "long-position": TrendingUp,
  "short-position": TrendingDown,
  "forecast": Target,
  "bars-pattern": LayoutGrid,
  "projection": Maximize2,
  "price-range": MoveVertical,
  "date-range": MoveHorizontal,
  "date-price-range": Maximize2,
  "rectangle": RectangleHorizontal,
  "rotated-rectangle": RectangleHorizontal,
  "circle": Circle,
  "triangle": Triangle,
  "ellipse": Circle,
  "arc": Spline,
  "path": Pencil,
  "polyline": Pencil,
  "curve": Spline,
  "double-curve": Spline,
  "text": Type,
  "callout": MessageSquare,
  "anchored-text": Bookmark,
  "note": MessageSquare,
  "price-note": Tag,
  "price-label": Tag,
  "flag-mark": Flag,
  "pin": Target,
  "comment": MessageSquare,
  "signpost": Flag,
  "table": LayoutGrid,
  "brush": Pencil,
  "highlighter": Pencil,
  "arrow": ArrowUp,
  "arrow-marker": ArrowUp,
  "arrow-mark-up": ArrowUp,
  "arrow-mark-down": ArrowDown,
}

function getIcon(toolId: string): LucideIcon {
  return ICON_MAP[toolId] || Minus
}

function SingleToolButton({ id, label, icon: Icon }: { id: string; label: string; icon: LucideIcon }) {
  const activeTool = useDrawingStore((s) => s.activeTool)
  const setActiveTool = useDrawingStore((s) => s.setActiveTool)
  const isActive = activeTool === id

  return (
    <button
      onClick={() => setActiveTool(id)}
      className={cn(
        "w-9 h-9 rounded-md flex items-center justify-center transition-colors",
        isActive
          ? "bg-primary/15 text-primary border border-primary/40"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
      )}
      title={label}
    >
      <Icon className="w-[18px] h-[18px]" />
    </button>
  )
}

function ToolGroupButton({
  group,
  openGroupId,
  onToggle,
}: {
  group: ToolGroup
  openGroupId: string | null
  onToggle: (id: string) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const activeTool = useDrawingStore((s) => s.activeTool)
  const setActiveTool = useDrawingStore((s) => s.setActiveTool)

  const activeInGroup = group.tools.find((t) => t.id === activeTool)
  const displayTool = activeInGroup || group.tools[0]
  const isGroupActive = !!activeInGroup
  const DisplayIcon = getIcon(displayTool.id)
  const isOpen = openGroupId === group.id

  const [flyoutPos, setFlyoutPos] = useState<{ top: number; left: number } | null>(null)

  const handleClick = () => {
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setFlyoutPos({ top: rect.top, left: rect.right + 4 })
    }
    onToggle(group.id)
  }

  const handleToolSelect = (tool: ToolDef) => {
    setActiveTool(tool.id)
    onToggle("")
  }

  return (
    <div className="relative flex flex-col items-center">
      <button
        ref={buttonRef}
        onClick={handleClick}
        className={cn(
          "w-9 h-9 rounded-md flex items-center justify-center transition-colors relative group",
          isGroupActive
            ? "bg-primary/15 text-primary border border-primary/40"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary",
          isOpen && "ring-1 ring-primary/30"
        )}
        title={`${group.label}: ${displayTool.label}`}
      >
        <DisplayIcon className="w-[18px] h-[18px]" />
        <svg
          className="absolute bottom-[2px] right-[2px] opacity-50"
          width="5" height="5" viewBox="0 0 5 5"
        >
          <path d="M5 0 L5 5 L0 5 Z" fill="currentColor" />
        </svg>
        {!isOpen && (
          <div className="absolute left-full ml-2 px-2.5 py-1.5 bg-card border border-border rounded text-xs font-medium text-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
            <span className="text-muted-foreground">{group.label}:</span>{" "}
            {displayTool.label}
          </div>
        )}
      </button>

      {isOpen && flyoutPos && (
        <div
          className="fixed z-[100] bg-card border border-border rounded-md shadow-2xl shadow-black/60 py-1 min-w-[220px] max-h-[70vh] overflow-y-auto scrollbar-none animate-in fade-in-0 slide-in-from-left-1 duration-100"
          style={{
            top: Math.min(flyoutPos.top, window.innerHeight - 400),
            left: flyoutPos.left,
          }}
        >
          <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-0.5">
            {group.label}
          </div>
          {group.tools.map((tool) => {
            const Icon = getIcon(tool.id)
            const isActive = activeTool === tool.id
            return (
              <button
                key={tool.id}
                onClick={() => handleToolSelect(tool)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-[7px] text-xs hover:bg-secondary/60 transition-colors",
                  isActive ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left font-medium">{tool.label}</span>
                {isActive && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function UtilButton({
  icon: Icon,
  label,
  active,
  onClick,
  destructive,
}: {
  icon: LucideIcon
  label: string
  active?: boolean
  onClick: () => void
  destructive?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-9 h-9 rounded-md flex items-center justify-center transition-colors",
        destructive
          ? "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          : active
            ? "bg-primary/15 text-primary border border-primary/40"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary"
      )}
      title={label}
    >
      <Icon className="w-[18px] h-[18px]" />
    </button>
  )
}

export function DrawingToolbar({ onRemoveAll }: { onRemoveAll?: () => void }) {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)

  const showDrawings = useDrawingStore((s) => s.showDrawings)
  const toggleShowDrawings = useDrawingStore((s) => s.toggleShowDrawings)
  const magnetMode = useDrawingStore((s) => s.magnetMode)
  const toggleMagnetMode = useDrawingStore((s) => s.toggleMagnetMode)
  const stayInDrawingMode = useDrawingStore((s) => s.stayInDrawingMode)
  const toggleStayInDrawingMode = useDrawingStore((s) => s.toggleStayInDrawingMode)
  const lockAll = useDrawingStore((s) => s.lockAll)
  const toggleLockAll = useDrawingStore((s) => s.toggleLockAll)
  const drawingCount = useDrawingStore((s) => s.drawingCount)

  useEffect(() => {
    if (!openGroupId) return
    const handler = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenGroupId(null)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [openGroupId])

  const handleToggleGroup = useCallback((id: string) => {
    setOpenGroupId((prev) => (prev === id ? null : id))
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroupId(null)
        const { activeTool, setActiveTool, selectDrawing } = useDrawingStore.getState()
        if (activeTool !== "cursor") setActiveTool("cursor")
        selectDrawing(null)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  return (
    <div
      ref={toolbarRef}
      className="flex flex-col items-center w-11 bg-background border-r border-border shrink-0 overflow-y-auto overflow-x-hidden scrollbar-none"
    >
      <div className="flex flex-col items-center py-2 gap-0.5">
        <SingleToolButton id="cursor" label="Cursor" icon={MousePointer2} />
        <SingleToolButton id="crosshair" label="Crosshair" icon={Crosshair} />

        {TOOL_GROUPS.map((group, i) => (
          <div key={group.id} className="flex flex-col items-center">
            {i === 0 && <div className="w-6 h-px bg-border my-1" />}
            {i > 0 && <div className="w-6 h-px bg-border my-1" />}
            <ToolGroupButton
              group={group}
              openGroupId={openGroupId}
              onToggle={handleToggleGroup}
            />
          </div>
        ))}

        <div className="w-6 h-px bg-border my-1.5" />

        <UtilButton icon={Magnet} label="Magnet Mode" active={magnetMode} onClick={toggleMagnetMode} />
        <UtilButton icon={Pencil} label="Stay in Drawing Mode" active={stayInDrawingMode} onClick={toggleStayInDrawingMode} />
        <UtilButton icon={lockAll ? Lock : Unlock} label={lockAll ? "Unlock All" : "Lock All"} active={lockAll} onClick={toggleLockAll} />

        <div className="w-6 h-px bg-border my-1.5" />

        <UtilButton
          icon={showDrawings ? Eye : EyeOff}
          label={showDrawings ? "Hide Drawings" : "Show Drawings"}
          onClick={toggleShowDrawings}
        />
        <UtilButton icon={Trash2} label="Delete All" onClick={() => onRemoveAll?.()} destructive />

        {drawingCount > 0 && (
          <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center mt-0.5">
            <span className="text-[10px] font-mono text-muted-foreground">{drawingCount}</span>
          </div>
        )}
      </div>
    </div>
  )
}
