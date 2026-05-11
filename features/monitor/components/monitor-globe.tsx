"use client"

import { useRef, useEffect, useCallback, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"
import type { MonitorSignal } from "../types"

const Globe = dynamic(() => import("./globe-wrapper"), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
})

function GlobeSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-[400px] w-[400px] animate-pulse rounded-full bg-card" />
    </div>
  )
}

interface MonitorGlobeProps {
  signals: MonitorSignal[]
  selectedSignal: MonitorSignal | null
  onSelectSignal: (signal: MonitorSignal | null) => void
  activeCategory: string
  focusSignal?: MonitorSignal | null
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#EF4444",
  high: "#F59E0B",
  low: "#22C55E",
}

const SEVERITY_RADIUS: Record<string, number> = {
  critical: 1.0,
  high: 0.7,
  low: 0.5,
}

const SEVERITY_WEIGHT: Record<string, number> = {
  critical: 1.0,
  high: 0.6,
  low: 0.2,
}

export function MonitorGlobe({
  signals,
  selectedSignal,
  onSelectSignal,
  activeCategory,
  focusSignal,
}: MonitorGlobeProps) {
  const globeRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const [hoveredSignal, setHoveredSignal] = useState<MonitorSignal | null>(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [zoomLevel, setZoomLevel] = useState(2.2)

  // Responsive sizing
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      setDimensions({ width: Math.floor(width), height: Math.floor(height) })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  // Auto-rotate + initial camera position + zoom tracking
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    const controls = globe.controls()
    if (controls) {
      controls.autoRotate = true
      controls.autoRotateSpeed = 0.4
      controls.enableZoom = true
      controls.zoomSpeed = 0.8
      controls.minDistance = 150
      controls.maxDistance = 500

      // Track zoom level (throttled) to scale point sizes
      let lastUpdate = 0
      const handleChange = () => {
        const now = Date.now()
        if (now - lastUpdate < 200) return
        lastUpdate = now
        const pov = globe.pointOfView()
        if (pov) setZoomLevel(pov.altitude)
      }
      controls.addEventListener("change", handleChange)
    }
    // Point of view towards Middle East / Europe (where most signals cluster)
    globe.pointOfView({ lat: 30, lng: 35, altitude: 2.2 }, 0)
  }, [])

  // Fly globe to focused signal location
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    const controls = globe.controls()

    if (focusSignal) {
      globe.pointOfView(
        { lat: focusSignal.lat, lng: focusSignal.lng, altitude: 1.5 },
        1000,
      )
      if (controls) controls.autoRotate = false
    } else {
      if (controls) controls.autoRotate = true
    }
  }, [focusSignal])

  const filteredSignals = useMemo(
    () =>
      activeCategory === "All"
        ? signals
        : signals.filter((s) => s.category === activeCategory.toLowerCase()),
    [signals, activeCategory]
  )

  // Scale factor: shrinks points when zoomed in so individual dots are distinguishable
  const zoomScale = useMemo(
    () => Math.max(0.15, Math.min(1.2, zoomLevel / 2.2)),
    [zoomLevel],
  )

  // Heatmap data - weight by severity
  const heatmapData = useMemo(
    () => [
      {
        points: filteredSignals.map((s) => ({
          lat: s.lat,
          lng: s.lng,
          weight: SEVERITY_WEIGHT[s.severity] ?? 0.2,
        })),
      },
    ],
    [filteredSignals]
  )

  // Embed zoom-scaled visual properties directly into data for react-globe.gl
  // (the library caches geometries and won't re-evaluate function accessors
  //  unless the data array itself changes)
  const pointsData = useMemo(
    () =>
      filteredSignals.map((s) => {
        const isFocused = !!(focusSignal && s.id === focusSignal.id)
        const base = SEVERITY_RADIUS[s.severity] ?? 0.35
        return {
          ...s,
          _radius: base * zoomScale * (isFocused ? 1.5 : 1),
          _color: isFocused ? "#D4FF2B" : (SEVERITY_COLORS[s.severity] ?? "#22C55E"),
          _altitude: isFocused ? 0.03 : 0.015,
          _ringColor: [
            isFocused ? "#D4FF2B" : (SEVERITY_COLORS[s.severity] ?? "#22C55E"),
            "transparent",
          ],
          _ringMaxRadius: isFocused ? 7 : s.severity === "critical" ? 5 : 3,
          _ringSpeed: isFocused ? 4 : s.severity === "critical" ? 3 : 2,
          _ringRepeat: isFocused ? 400 : s.severity === "critical" ? 600 : 900,
        }
      }),
    [filteredSignals, zoomScale, focusSignal],
  )

  // Labels only for critical signals
  const labelsData = useMemo(
    () =>
      filteredSignals
        .filter((s) => s.severity === "critical")
        .map((s) => ({
          lat: s.lat,
          lng: s.lng,
          text: s.countryCode,
          color: SEVERITY_COLORS[s.severity] ?? "#22C55E",
          size: 0.6,
          signal: s,
        })),
    [filteredSignals]
  )

  // Arcs between related signals (connect critical signals to show tension corridors)
  const arcsData = useMemo(() => {
    const criticalSignals = filteredSignals.filter((s) => s.severity === "critical")
    const arcs: Array<{
      startLat: number
      startLng: number
      endLat: number
      endLng: number
      color: string[]
    }> = []
    for (let i = 0; i < criticalSignals.length - 1; i++) {
      arcs.push({
        startLat: criticalSignals[i].lat,
        startLng: criticalSignals[i].lng,
        endLat: criticalSignals[i + 1].lat,
        endLng: criticalSignals[i + 1].lng,
        color: ["rgba(239,68,68,0.6)", "rgba(239,68,68,0.1)"],
      })
    }
    return arcs
  }, [filteredSignals])

  // Track mouse position relative to container for hover tooltip
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
    }
    container.addEventListener("mousemove", handleMouseMove)
    return () => container.removeEventListener("mousemove", handleMouseMove)
  }, [])

  const handlePointHover = useCallback(
    (point: object | null) => {
      setHoveredSignal(point ? (point as MonitorSignal) : null)
    },
    []
  )

  const handlePointClick = useCallback(
    (point: object) => {
      setHoveredSignal(null)
      onSelectSignal(point as MonitorSignal)
    },
    [onSelectSignal]
  )

  const handleGlobeClick = useCallback(() => {
    onSelectSignal(null)
  }, [onSelectSignal])

  const hoveredElapsed = hoveredSignal
    ? Math.floor((Date.now() - hoveredSignal.timestamp.getTime()) / 60_000)
    : 0
  const hoveredTimeLabel = hoveredElapsed < 1 ? "just now" : `${hoveredElapsed}m ago`

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <Globe
        ref={globeRef}
        globeImageUrl="/textures/earth-topology.png"
        bumpImageUrl="/textures/earth-topology.png"
        backgroundColor="rgba(0,0,0,0)"
        showAtmosphere={true}
        atmosphereColor="#ff6b35"
        atmosphereAltitude={0.2}
        showGraticules={true}
        // Points layer - signal markers (data includes pre-computed visual props)
        pointsData={pointsData}
        pointLat="lat"
        pointLng="lng"
        pointColor="_color"
        pointRadius="_radius"
        pointAltitude="_altitude"
        pointsMerge={false}
        pointsTransitionDuration={0}
        onPointClick={handlePointClick}
        onPointHover={handlePointHover}
        // Rings layer - pulsing ripples
        ringsData={pointsData}
        ringLat="lat"
        ringLng="lng"
        ringColor="_ringColor"
        ringMaxRadius="_ringMaxRadius"
        ringPropagationSpeed="_ringSpeed"
        ringRepeatPeriod="_ringRepeat"
        // Arcs layer - tension corridors between critical signals
        arcsData={arcsData}
        arcColor="color"
        arcDashLength={0.4}
        arcDashGap={0.2}
        arcDashAnimateTime={1500}
        arcStroke={0.5}
        // Labels layer - country codes
        labelsData={labelsData}
        labelLat="lat"
        labelLng="lng"
        labelText="text"
        labelColor="color"
        labelSize="size"
        labelDotRadius={0}
        labelAltitude={0.02}
        labelResolution={2}
        // Interaction
        onGlobeClick={handleGlobeClick}
        width={dimensions.width}
        height={dimensions.height}
      />

      {/* Hover tooltip */}
      {hoveredSignal && !selectedSignal && (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: mousePos.x + 16,
            top: mousePos.y - 8,
          }}
        >
          <div className="w-[260px] rounded-sm border border-border bg-card/95 backdrop-blur-sm p-2.5 shadow-xl">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-[10px] font-semibold uppercase font-mono",
                  hoveredSignal.severity === "critical"
                    ? "bg-destructive/20 text-destructive"
                    : hoveredSignal.severity === "high"
                      ? "bg-amber-500/20 text-amber-500"
                      : "bg-success/20 text-success"
                )}
              >
                {hoveredSignal.severity}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {hoveredSignal.countryFlag} {hoveredSignal.country}
              </span>
              <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                {hoveredTimeLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-display font-semibold text-foreground leading-snug line-clamp-2">
              {hoveredSignal.headline}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground leading-snug line-clamp-2">
              {hoveredSignal.summary}
            </p>
            {hoveredSignal.relatedMarketMove && (
              <p className="mt-1.5 font-mono text-[10px] font-semibold text-success">
                {hoveredSignal.relatedMarketMove}
              </p>
            )}
            <p className="mt-1.5 font-mono text-[9px] text-muted-foreground/60">
              Click to view details
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
