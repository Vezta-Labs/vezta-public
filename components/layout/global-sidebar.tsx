"use client"

import { useState, useCallback, useRef } from "react"
import { useTerminalSidebarStore } from "@/features/terminal/store/use-terminal-sidebar-store"
import { TerminalSidebar } from "@/features/terminal/components/terminal-sidebar"
import { useIsDesktop } from "@/hooks/use-media-query"

const MIN_SIDEBAR_WIDTH = 260
const MAX_SIDEBAR_WIDTH = 520
const DEFAULT_SIDEBAR_WIDTH = 380

export function GlobalSidebar({ children }: { children: React.ReactNode }) {
  const { sidebarOpen } = useTerminalSidebarStore()
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH)
  const [isResizing, setIsResizing] = useState(false)
  const isDragging = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDesktop = useIsDesktop()

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current = true
    setIsResizing(true)
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const newWidth = e.clientX - rect.left
      setSidebarWidth(Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, newWidth)))
    }

    const handleMouseUp = () => {
      isDragging.current = false
      setIsResizing(false)
      document.body.style.cursor = ""
      document.body.style.userSelect = ""
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }

    document.addEventListener("mousemove", handleMouseMove)
    document.addEventListener("mouseup", handleMouseUp)
  }, [])

  return (
    <div ref={containerRef} className="flex-1 flex overflow-hidden">
      {/* Desktop: Inline sidebar */}
      {isDesktop && (
        <>
          <div
            className={`shrink-0 border-r border-border overflow-hidden ${isResizing ? "" : "transition-[width] duration-200 ease-in-out"}`}
            style={{ width: sidebarOpen ? sidebarWidth : 0, borderRightWidth: sidebarOpen ? 1 : 0 }}
          >
            <div className="h-full" style={{ width: sidebarWidth }}>
              <TerminalSidebar />
            </div>
          </div>

          {/* Resize Handle */}
          {sidebarOpen && (
            <div
              onMouseDown={handleMouseDown}
              className="w-[3px] shrink-0 cursor-col-resize bg-transparent hover:bg-primary/30 active:bg-primary/50 transition-colors relative group"
            >
              <div className="absolute inset-y-0 -left-1 -right-1" />
            </div>
          )}
        </>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {children}
      </div>
    </div>
  )
}
