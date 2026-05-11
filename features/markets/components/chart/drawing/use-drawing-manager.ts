"use client"

import { useEffect, useRef, useCallback } from "react"
import type { IChartApi, ISeriesApi, SeriesType, MouseEventParams, Time } from "lightweight-charts"
import { DrawingManager, getToolRegistry, type Anchor } from "lightweight-charts-drawing"
import { useDrawingStore } from "./store"

const registry = getToolRegistry()

export function useDrawingManager(
  chart: IChartApi | null,
  series: ISeriesApi<SeriesType> | null,
  containerEl: HTMLElement | null,
) {
  const managerRef = useRef<DrawingManager | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<SeriesType> | null>(null)
  const pendingAnchorsRef = useRef<Anchor[]>([])
  const previewDrawingIdRef = useRef<string | null>(null)

  const activeTool = useDrawingStore((s) => s.activeTool)
  const selectedId = useDrawingStore((s) => s.selectedId)
  const activeColor = useDrawingStore((s) => s.activeColor)
  const activeLineWidth = useDrawingStore((s) => s.activeLineWidth)
  const showDrawings = useDrawingStore((s) => s.showDrawings)
  const stayInDrawingMode = useDrawingStore((s) => s.stayInDrawingMode)
  const setActiveTool = useDrawingStore((s) => s.setActiveTool)
  const selectDrawing = useDrawingStore((s) => s.selectDrawing)
  const setDrawingCount = useDrawingStore((s) => s.setDrawingCount)

  useEffect(() => { chartRef.current = chart }, [chart])
  useEffect(() => { seriesRef.current = series }, [series])

  // Attach / detach DrawingManager
  useEffect(() => {
    if (!chart || !series || !containerEl) return

    const manager = new DrawingManager()
    manager.attach(chart, series, containerEl)
    managerRef.current = manager

    const unsubAdded = manager.on("drawing:added", () => {
      setDrawingCount(manager.getAllDrawings().length)
    })

    const unsubSelected = manager.on("drawing:selected", () => {
      const selected = manager.getSelectedDrawing()
      selectDrawing(selected?.id ?? null)
    })

    const unsubDeselected = manager.on("drawing:deselected", () => {
      selectDrawing(null)
    })

    const unsubRemoved = manager.on("drawing:removed", () => {
      setDrawingCount(manager.getAllDrawings().length)
    })

    const unsubCleared = manager.on("drawing:cleared", () => {
      setDrawingCount(0)
    })

    return () => {
      unsubAdded()
      unsubSelected()
      unsubDeselected()
      unsubRemoved()
      unsubCleared()
      managerRef.current = null
      try { manager.detach() } catch { /* noop */ }
    }
  }, [chart, series, containerEl, setActiveTool, selectDrawing, setDrawingCount])

  // Disable chart panning/scaling when drawing tool is active OR a drawing is selected
  useEffect(() => {
    const c = chartRef.current
    if (!c) return

    const isDrawingTool = activeTool !== "cursor" && activeTool !== "crosshair" && !!registry.get(activeTool)
    const needsLock = isDrawingTool || selectedId !== null

    c.applyOptions({
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: !needsLock,
        horzTouchDrag: !needsLock,
        vertTouchDrag: !needsLock,
      },
      handleScale: {
        mouseWheel: true,
        pinch: !needsLock,
        axisPressedMouseMove: !needsLock,
        axisDoubleClickReset: !needsLock,
      },
    })
  }, [activeTool, selectedId])

  // Interactive drawing creation via chart click events
  useEffect(() => {
    const c = chartRef.current
    const s = seriesRef.current
    const mgr = managerRef.current
    if (!c || !s || !mgr) return

    const isDrawingTool = activeTool !== "cursor" && activeTool !== "crosshair"
    const toolDef = isDrawingTool ? registry.get(activeTool) : undefined

    if (!toolDef) {
      mgr.setActiveTool(null)
      pendingAnchorsRef.current = []
      // Remove any in-progress preview
      if (previewDrawingIdRef.current) {
        try { mgr.removeDrawing(previewDrawingIdRef.current) } catch { /* noop */ }
        previewDrawingIdRef.current = null
      }
      return
    }

    mgr.setActiveTool(activeTool)
    pendingAnchorsRef.current = []

    const requiredAnchors = toolDef.requiredAnchors ?? 2

    const getAnchorFromParam = (param: MouseEventParams<Time>): Anchor | null => {
      if (!param.point || param.time === undefined) return null
      const price = s.coordinateToPrice(param.point.y as number)
      if (price === null) return null
      return { time: param.time, price }
    }

    const finishDrawing = (anchors: Anchor[]) => {
      // Remove preview if present
      if (previewDrawingIdRef.current) {
        try { mgr.removeDrawing(previewDrawingIdRef.current) } catch { /* noop */ }
        previewDrawingIdRef.current = null
      }

      const id = crypto.randomUUID()
      const drawing = registry.createDrawing(activeTool, id, anchors, {
        lineColor: activeColor,
        lineWidth: activeLineWidth,
      })
      if (drawing) {
        mgr.addDrawing(drawing)
      }

      pendingAnchorsRef.current = []

      if (!stayInDrawingMode) {
        setActiveTool("cursor")
      }
    }

    const updatePreview = (anchors: Anchor[]) => {
      if (anchors.length < 2) return

      // Remove old preview
      if (previewDrawingIdRef.current) {
        try { mgr.removeDrawing(previewDrawingIdRef.current) } catch { /* noop */ }
      }

      const previewId = `preview-${Date.now()}`
      const preview = registry.createDrawing(activeTool, previewId, anchors, {
        lineColor: activeColor,
        lineWidth: activeLineWidth,
        lineDash: [4, 4],
      })
      if (preview) {
        mgr.addDrawing(preview)
        previewDrawingIdRef.current = previewId
      }
    }

    const handleClick = (param: MouseEventParams<Time>) => {
      const anchor = getAnchorFromParam(param)
      if (!anchor) return

      pendingAnchorsRef.current = [...pendingAnchorsRef.current, anchor]

      if (pendingAnchorsRef.current.length >= requiredAnchors) {
        finishDrawing(pendingAnchorsRef.current)
      }
    }

    const handleCrosshairMove = (param: MouseEventParams<Time>) => {
      if (pendingAnchorsRef.current.length === 0) return
      const anchor = getAnchorFromParam(param)
      if (!anchor) return
      updatePreview([...pendingAnchorsRef.current, anchor])
    }

    c.subscribeClick(handleClick)
    c.subscribeCrosshairMove(handleCrosshairMove)

    return () => {
      c.unsubscribeClick(handleClick)
      c.unsubscribeCrosshairMove(handleCrosshairMove)
      // Clean up preview on tool change
      if (previewDrawingIdRef.current && managerRef.current) {
        try { managerRef.current.removeDrawing(previewDrawingIdRef.current) } catch { /* noop */ }
        previewDrawingIdRef.current = null
      }
      pendingAnchorsRef.current = []
    }
  }, [activeTool, activeColor, activeLineWidth, stayInDrawingMode, setActiveTool])

  // Body-drag: move the entire selected drawing when dragging its body (not an anchor)
  useEffect(() => {
    const el = containerEl
    const mgr = managerRef.current
    if (!el || !mgr) return

    let isDraggingBody = false
    let startPixel: { x: number; y: number } | null = null
    let startAnchors: Anchor[] = []
    let dragDrawingId: string | null = null

    const getPoint = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      return { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    const onMouseDown = (e: MouseEvent) => {
      const sid = useDrawingStore.getState().selectedId
      if (!sid) return
      const drawing = mgr.getDrawing(sid)
      if (!drawing || drawing.options.locked) return

      const pt = getPoint(e)

      // If it's an anchor hit, let the manager handle it (anchor resize)
      const anchorIdx = mgr.hitTestAnchor(pt)
      if (anchorIdx !== null) return

      // Check if it's a body hit on the selected drawing
      const hitDrawing = mgr.hitTest(pt)
      if (!hitDrawing || hitDrawing.id !== sid) return

      isDraggingBody = true
      startPixel = pt
      startAnchors = drawing.anchors.map((a) => ({ ...a }))
      dragDrawingId = sid
      drawing.setState("editing")
      e.preventDefault()
      e.stopPropagation()
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!isDraggingBody || !startPixel || !dragDrawingId) return

      const c = chartRef.current
      const s = seriesRef.current
      if (!c || !s) return

      const pt = getPoint(e)
      const ts = c.timeScale()

      // Convert pixel delta to chart coordinate delta
      const startTime = ts.coordinateToTime(startPixel.x as number)
      const startPrice = s.coordinateToPrice(startPixel.y as number)
      const curTime = ts.coordinateToTime(pt.x as number)
      const curPrice = s.coordinateToPrice(pt.y as number)
      if (startTime === null || startPrice === null || curTime === null || curPrice === null) return

      const dt = (curTime as number) - (startTime as number)
      const dp = curPrice - startPrice

      const drawing = mgr.getDrawing(dragDrawingId)
      if (!drawing) return

      const newAnchors = startAnchors.map((a) => ({
        time: ((a.time as number) + dt) as Time,
        price: a.price + dp,
      }))
      drawing.setAnchors(newAnchors)

      e.preventDefault()
      e.stopPropagation()
    }

    const onMouseUp = () => {
      if (isDraggingBody && dragDrawingId) {
        const drawing = mgr.getDrawing(dragDrawingId)
        if (drawing) drawing.setState("selected")
      }
      isDraggingBody = false
      startPixel = null
      startAnchors = []
      dragDrawingId = null
    }

    // Use capture phase so we intercept before the chart/manager handlers
    el.addEventListener("mousedown", onMouseDown, { capture: true })
    window.addEventListener("mousemove", onMouseMove)
    window.addEventListener("mouseup", onMouseUp)

    return () => {
      el.removeEventListener("mousedown", onMouseDown, { capture: true })
      window.removeEventListener("mousemove", onMouseMove)
      window.removeEventListener("mouseup", onMouseUp)
    }
  }, [containerEl, selectedId])

  useEffect(() => {
    const mgr = managerRef.current
    if (!mgr) return
    const drawings = mgr.getAllDrawings()
    for (const d of drawings) {
      d.updateOptions({ visible: showDrawings })
    }
  }, [showDrawings])

  const removeAll = useCallback(() => {
    managerRef.current?.clearAll()
    setDrawingCount(0)
  }, [setDrawingCount])

  const removeSelected = useCallback(() => {
    const id = useDrawingStore.getState().selectedId
    if (id && managerRef.current) {
      managerRef.current.removeDrawing(id)
      selectDrawing(null)
      setDrawingCount(managerRef.current.getAllDrawings().length)
    }
  }, [selectDrawing, setDrawingCount])

  const exportDrawings = useCallback(() => {
    return managerRef.current?.exportDrawings() ?? null
  }, [])

  const importDrawings = useCallback((json: any) => {
    managerRef.current?.importDrawings(json, (type, data) => {
      return registry.createDrawing(type, data.id, data.anchors, data.style, data.options) ?? null
    })
    setDrawingCount(managerRef.current?.getAllDrawings().length ?? 0)
  }, [setDrawingCount])

  return {
    manager: managerRef,
    removeAll,
    removeSelected,
    exportDrawings,
    importDrawings,
  }
}
