"use client"

import { useEffect, useMemo, useRef, useState, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"

// ── Deterministic random ──

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

// ── Types ──

interface Node {
  id: number
  x: number // percentage 0-100
  y: number // percentage 0-100
  radius: number // px
  isBrain: boolean
}

interface Edge {
  id: string
  from: number
  to: number
}

interface SignalPulse {
  id: number
  edgeIndex: number
  progress: number
  targetNodeId: number
}

// ── Node generation ──
// Scatter 18 nodes with center-bias distribution. Node at index 0 is the "brain".

const PROXIMITY_THRESHOLD = 32 // percentage distance for edge connection
const BRAIN_INDEX = 0

function generateNodes(): Node[] {
  const nodes: Node[] = []

  // Brain node — center-right
  nodes.push({
    id: 0,
    x: 58,
    y: 46,
    radius: 14,
    isBrain: true,
  })

  // Remaining 17 nodes with center-biased distribution
  for (let i = 1; i <= 17; i++) {
    const seed = i * 137 + 43
    // Use gaussian-like distribution to cluster toward center
    const rawX = seededRandom(seed) + seededRandom(seed + 100) + seededRandom(seed + 200)
    const rawY = seededRandom(seed + 1) + seededRandom(seed + 101) + seededRandom(seed + 201)
    // Map sum of 3 uniform [0,1) to roughly [0,1) with center bias
    const x = (rawX / 3) * 70 + 15 // 15% to 85%
    const y = (rawY / 3) * 60 + 20 // 20% to 80%
    const radius = seededRandom(seed + 2) * 4 + 4 // 4-8px

    nodes.push({ id: i, x, y, radius, isBrain: false })
  }

  return nodes
}

function distance(a: Node, b: Node): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

function generateEdges(nodes: Node[]): Edge[] {
  const edges: Edge[] = []
  const brain = nodes[BRAIN_INDEX]

  // Connect brain to its 6 nearest non-brain nodes
  const sortedByDistToBrain = nodes
    .filter((n) => !n.isBrain)
    .sort((a, b) => distance(a, brain) - distance(b, brain))

  const brainConnections = sortedByDistToBrain.slice(0, 6)
  for (const node of brainConnections) {
    edges.push({ id: `${brain.id}-${node.id}`, from: brain.id, to: node.id })
  }

  // Connect remaining nodes within proximity threshold (skip duplicates and brain edges)
  const brainEdgeSet = new Set(edges.map((e) => e.id))
  for (let i = 1; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dist = distance(nodes[i], nodes[j])
      const edgeId = `${nodes[i].id}-${nodes[j].id}`
      if (dist < PROXIMITY_THRESHOLD && !brainEdgeSet.has(edgeId)) {
        edges.push({ id: edgeId, from: nodes[i].id, to: nodes[j].id })
      }
    }
  }

  return edges
}

// ── Component ──

export function FeatureNeural() {
  const nodes = useMemo(() => generateNodes(), [])
  const edges = useMemo(() => generateEdges(nodes), [nodes])

  // Track which node IDs are currently "active" (lit up)
  const [activeNodes, setActiveNodes] = useState<Set<number>>(() => new Set())
  const [signalPulses, setSignalPulses] = useState<SignalPulse[]>([])
  const pulseIdRef = useRef(0)

  // Edges connected to the brain node for signal pulses
  const brainEdgeIndices = useMemo(() => {
    const indices: number[] = []
    edges.forEach((e, i) => {
      if (e.from === BRAIN_INDEX || e.to === BRAIN_INDEX) {
        indices.push(i)
      }
    })
    return indices
  }, [edges])

  // ── Random node activation ──
  useEffect(() => {
    const interval = setInterval(() => {
      // Pick 2-3 random nodes to activate
      const count = Math.floor(Math.random() * 2) + 2
      const newActive = new Set<number>()
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * nodes.length)
        newActive.add(nodes[idx].id)
      }
      setActiveNodes((prev) => {
        const merged = new Set(prev)
        newActive.forEach((id) => merged.add(id))
        return merged
      })

      // Deactivate after 1.5s
      setTimeout(() => {
        setActiveNodes((prev) => {
          const next = new Set(prev)
          newActive.forEach((id) => next.delete(id))
          return next
        })
      }, 1500)
    }, 1500)

    return () => clearInterval(interval)
  }, [nodes])

  // ── Signal pulse from brain ──
  useEffect(() => {
    const interval = setInterval(() => {
      // Pick 2-3 random brain edges
      const count = Math.floor(Math.random() * 2) + 2
      const chosen: number[] = []
      for (let i = 0; i < count; i++) {
        const idx =
          brainEdgeIndices[Math.floor(Math.random() * brainEdgeIndices.length)]
        if (!chosen.includes(idx)) chosen.push(idx)
      }

      const newPulses = chosen.map((edgeIdx) => {
        const edge = edges[edgeIdx]
        const targetId = edge.from === BRAIN_INDEX ? edge.to : edge.from
        return {
          id: ++pulseIdRef.current,
          edgeIndex: edgeIdx,
          progress: 0,
          targetNodeId: targetId,
        }
      })

      setSignalPulses((prev) => [...prev, ...newPulses])

      // Flash destination nodes after pulse travel time
      setTimeout(() => {
        const targetIds = newPulses.map((p) => p.targetNodeId)
        setActiveNodes((prev) => {
          const next = new Set(prev)
          targetIds.forEach((id) => next.add(id))
          return next
        })

        // Remove the flash after a beat
        setTimeout(() => {
          setActiveNodes((prev) => {
            const next = new Set(prev)
            targetIds.forEach((id) => next.delete(id))
            return next
          })
        }, 800)
      }, 1000)

      // Clean up pulses after animation completes
      setTimeout(() => {
        const pulseIds = new Set(newPulses.map((p) => p.id))
        setSignalPulses((prev) => prev.filter((p) => !pulseIds.has(p.id)))
      }, 1200)
    }, 3000)

    return () => clearInterval(interval)
  }, [brainEdgeIndices, edges])

  // Derive whether an edge should glow (both endpoints active)
  const isEdgeActive = useCallback(
    (edge: Edge) => activeNodes.has(edge.from) && activeNodes.has(edge.to),
    [activeNodes]
  )

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[400px] lg:min-h-[600px] bg-black overflow-hidden">
      {/* ── Ambient dot grid ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(212,255,43,0.02) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* ── Radar rings around brain node ── */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {[90, 150, 220].map((r, i) => (
          <circle
            key={`radar-${i}`}
            cx={`${nodes[BRAIN_INDEX].x}%`}
            cy={`${nodes[BRAIN_INDEX].y}%`}
            r={r}
            fill="none"
            stroke="rgba(212,255,43,0.03)"
            strokeWidth={1}
          />
        ))}
      </svg>

      {/* ── Main SVG canvas ── */}
      <svg className="absolute inset-0 w-full h-full">
        <defs>
          {/* Glow filter for active nodes */}
          <filter id="neural-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Stronger glow for brain node */}
          <filter id="neural-glow-brain" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Pulse dot glow */}
          <filter id="neural-pulse-glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ── Edges ── */}
        {edges.map((edge) => {
          const fromNode = nodes[edge.from]
          const toNode = nodes[edge.to]
          const active = isEdgeActive(edge)

          return (
            <motion.line
              key={edge.id}
              x1={`${fromNode.x}%`}
              y1={`${fromNode.y}%`}
              x2={`${toNode.x}%`}
              y2={`${toNode.y}%`}
              stroke="#D4FF2B"
              strokeWidth={1}
              initial={{ opacity: 0.05 }}
              animate={{ opacity: active ? 0.3 : 0.05 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            />
          )
        })}

        {/* ── Nodes ── */}
        {nodes.map((node) => {
          const isActive = activeNodes.has(node.id)

          if (node.isBrain) {
            return (
              <g key={node.id}>
                {/* Outer dashed rotating ring */}
                <circle
                  cx={`${node.x}%`}
                  cy={`${node.y}%`}
                  r={node.radius + 8}
                  fill="none"
                  stroke="rgba(212,255,43,0.2)"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                  className="animate-[neural-spin_12s_linear_infinite]"
                  style={{
                    transformOrigin: `${node.x}% ${node.y}%`,
                  }}
                />

                {/* Inner solid ring */}
                <circle
                  cx={`${node.x}%`}
                  cy={`${node.y}%`}
                  r={node.radius + 3}
                  fill="none"
                  stroke="rgba(212,255,43,0.25)"
                  strokeWidth={1}
                />

                {/* Core circle with pulse */}
                <motion.circle
                  cx={`${node.x}%`}
                  cy={`${node.y}%`}
                  r={node.radius}
                  fill="rgba(212,255,43,0.3)"
                  filter="url(#neural-glow-brain)"
                  animate={{
                    r: [node.radius, node.radius * 1.15, node.radius],
                    fillOpacity: [0.3, 0.5, 0.3],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </g>
            )
          }

          return (
            <motion.circle
              key={node.id}
              cx={`${node.x}%`}
              cy={`${node.y}%`}
              r={node.radius}
              fill="#D4FF2B"
              filter={isActive ? "url(#neural-glow)" : undefined}
              initial={{ opacity: 0.15, scale: 1 }}
              animate={{
                opacity: isActive ? 0.9 : 0.15,
                scale: isActive ? 1.3 : 1,
              }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              style={{
                transformOrigin: `${node.x}% ${node.y}%`,
              }}
            />
          )
        })}

        {/* ── Signal pulses ── */}
        <AnimatePresence>
          {signalPulses.map((pulse) => {
            const edge = edges[pulse.edgeIndex]
            if (!edge) return null

            const brain = nodes[BRAIN_INDEX]
            const target = nodes[pulse.targetNodeId]

            return (
              <motion.circle
                key={pulse.id}
                r={4}
                fill="#D4FF2B"
                filter="url(#neural-pulse-glow)"
                initial={{
                  cx: `${brain.x}%`,
                  cy: `${brain.y}%`,
                  opacity: 1,
                }}
                animate={{
                  cx: `${target.x}%`,
                  cy: `${target.y}%`,
                  opacity: [1, 1, 0.6],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 1,
                  ease: "easeInOut",
                }}
              />
            )
          })}
        </AnimatePresence>
      </svg>

      {/* ── Subtle vignette for depth ── */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_60%_46%,transparent_25%,rgba(0,0,0,0.5)_70%,rgba(0,0,0,0.85)_100%)]" />

    </div>
  )
}
