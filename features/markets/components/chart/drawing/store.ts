"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { DrawingToolId, LineStyle } from "./types"
import { DRAWING_COLORS } from "./types"

interface DrawingState {
  selectedId: string | null
  showDrawings: boolean

  activeTool: DrawingToolId
  activeColor: string
  activeLineWidth: number
  activeLineStyle: LineStyle

  magnetMode: boolean
  stayInDrawingMode: boolean
  lockAll: boolean

  drawingCount: number

  setActiveTool: (tool: DrawingToolId) => void
  setActiveColor: (color: string) => void
  setActiveLineWidth: (width: number) => void
  setActiveLineStyle: (style: LineStyle) => void

  selectDrawing: (id: string | null) => void
  toggleShowDrawings: () => void
  toggleMagnetMode: () => void
  toggleStayInDrawingMode: () => void
  toggleLockAll: () => void

  setDrawingCount: (count: number) => void
}

export const useDrawingStore = create<DrawingState>()(
  persist(
    (set) => ({
      selectedId: null,
      showDrawings: true,

      activeTool: "cursor",
      activeColor: DRAWING_COLORS[0],
      activeLineWidth: 2,
      activeLineStyle: "solid",

      magnetMode: false,
      stayInDrawingMode: false,
      lockAll: false,

      drawingCount: 0,

      setActiveTool: (tool) => set({ activeTool: tool, selectedId: null }),
      setActiveColor: (color) => set({ activeColor: color }),
      setActiveLineWidth: (width) => set({ activeLineWidth: width }),
      setActiveLineStyle: (style) => set({ activeLineStyle: style }),

      selectDrawing: (id) => set({ selectedId: id }),
      toggleShowDrawings: () => set((s) => ({ showDrawings: !s.showDrawings })),
      toggleMagnetMode: () => set((s) => ({ magnetMode: !s.magnetMode })),
      toggleStayInDrawingMode: () => set((s) => ({ stayInDrawingMode: !s.stayInDrawingMode })),
      toggleLockAll: () => set((s) => ({ lockAll: !s.lockAll })),

      setDrawingCount: (count) => set({ drawingCount: count }),
    }),
    {
      name: "vezta-chart-drawings-v2",
      partialize: (state) => ({
        showDrawings: state.showDrawings,
        activeColor: state.activeColor,
        activeLineWidth: state.activeLineWidth,
        activeLineStyle: state.activeLineStyle,
        magnetMode: state.magnetMode,
        stayInDrawingMode: state.stayInDrawingMode,
      }),
    }
  )
)
