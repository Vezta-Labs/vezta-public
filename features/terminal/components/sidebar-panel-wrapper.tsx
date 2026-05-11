"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, ChevronDown, ChevronRight, X, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SidebarPanelId } from "../store/use-terminal-sidebar-store"

interface SidebarPanelWrapperProps {
  id: SidebarPanelId
  title: string
  badge?: string | number
  collapsed: boolean
  onToggleCollapse: () => void
  onClose: () => void
  onExpand?: () => void
  children: React.ReactNode
  className?: string
}

export function SidebarPanelWrapper({
  id,
  title,
  badge,
  collapsed,
  onToggleCollapse,
  onClose,
  onExpand,
  children,
  className,
}: SidebarPanelWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col border-b border-border bg-background",
        isDragging && "opacity-50 z-50 shadow-lg",
        collapsed ? "shrink-0" : "min-h-0 flex-1",
        className
      )}
    >
      {/* Panel Header */}
      <div className="flex items-center h-8 px-2 border-b border-border shrink-0 bg-[#080808]">
        {/* Drag Handle */}
        <button
          className="flex items-center justify-center w-5 h-5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        {/* Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className="flex items-center gap-1.5 flex-1 min-w-0 ml-1 text-left"
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
          ) : (
            <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
          )}
          <span className="text-[12px] font-semibold truncate">{title}</span>
          {badge !== undefined && (
            <span className="bg-primary/20 text-primary px-1.5 py-px rounded text-[9px] font-bold shrink-0">
              {badge}
            </span>
          )}
        </button>

        {/* Actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          {onExpand && (
            <button
              onClick={onExpand}
              className="flex items-center justify-center w-5 h-5 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
          <button
            onClick={onClose}
            className="flex items-center justify-center w-5 h-5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Panel Content */}
      {!collapsed && (
        <div className="flex-1 min-h-0 overflow-hidden">
          {children}
        </div>
      )}
    </div>
  )
}
