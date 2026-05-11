"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

export type SidebarPanelId = "watchlist" | "tracker"

interface PanelState {
  visible: boolean
  collapsed: boolean
}

interface TerminalSidebarState {
  sidebarOpen: boolean
  panelOrder: SidebarPanelId[]
  panels: Record<SidebarPanelId, PanelState>
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  togglePanelVisibility: (id: SidebarPanelId) => void
  togglePanelCollapsed: (id: SidebarPanelId) => void
  setPanelOrder: (order: SidebarPanelId[]) => void
  closePanel: (id: SidebarPanelId) => void
  openPanel: (id: SidebarPanelId) => void
}

export const useTerminalSidebarStore = create<TerminalSidebarState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      panelOrder: ["watchlist", "tracker"],
      panels: {
        watchlist: { visible: true, collapsed: false },
        tracker: { visible: true, collapsed: false },
      },
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      togglePanelVisibility: (id) =>
        set((s) => ({
          panels: {
            ...s.panels,
            [id]: { ...s.panels[id], visible: !s.panels[id].visible },
          },
        })),
      togglePanelCollapsed: (id) =>
        set((s) => ({
          panels: {
            ...s.panels,
            [id]: { ...s.panels[id], collapsed: !s.panels[id].collapsed },
          },
        })),
      setPanelOrder: (order) => set({ panelOrder: order }),
      closePanel: (id) =>
        set((s) => {
          const updated = {
            ...s.panels,
            [id]: { ...s.panels[id], visible: false },
          }
          // Auto-close sidebar when all panels are hidden
          const anyVisible = Object.values(updated).some((p) => p.visible)
          return { panels: updated, ...(anyVisible ? {} : { sidebarOpen: false }) }
        }),
      openPanel: (id) =>
        set((s) => ({
          sidebarOpen: true,
          panels: {
            ...s.panels,
            [id]: { ...s.panels[id], visible: true },
          },
        })),
    }),
    {
      name: "vezta-terminal-sidebar",
    }
  )
)
