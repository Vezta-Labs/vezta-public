"use client"

import { motion } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"

// ── Deterministic random ──

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

// ── Types ──

interface BeamPath {
  id: string
  d: string
  pathLength: number
  duration: number
  delay: number
  opacity: number
}

interface Particle {
  id: number
  x: number
  y: number
  size: number
  duration: number
  delay: number
  dx: number
  dy: number
  opacity: number
}

// ── Path generation ──
// Bezier curves from source nodes to central node

function generateBeamPaths(): BeamPath[] {
  // Source positions (left side)
  const polymarketCenter = { x: 180, y: 190 }
  const kalshiCenter = { x: 180, y: 410 }

  // Central node (center-right)
  const centralNode = { x: 680, y: 300 }

  const paths: BeamPath[] = []

  // Polymarket beams (4 paths with different curvatures)
  const polyOffsets = [
    { sy: -20, cy1: -60, cy2: -40, ey: -15 },
    { sy: 0, cy1: -30, cy2: 10, ey: -5 },
    { sy: 10, cy1: 20, cy2: -20, ey: 5 },
    { sy: 25, cy1: 50, cy2: 30, ey: 15 },
  ]

  polyOffsets.forEach((off, i) => {
    const sx = polymarketCenter.x + 60
    const sy = polymarketCenter.y + off.sy
    const ex = centralNode.x - 35
    const ey = centralNode.y + off.ey
    const cx1 = sx + (ex - sx) * 0.35
    const cy1 = sy + off.cy1
    const cx2 = sx + (ex - sx) * 0.65
    const cy2 = ey + off.cy2
    const seed = i * 137 + 7

    paths.push({
      id: `poly-${i}`,
      d: `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${ex} ${ey}`,
      pathLength: 600 + seededRandom(seed) * 100,
      duration: 3.5 + seededRandom(seed + 1) * 2.5,
      delay: seededRandom(seed + 2) * 2,
      opacity: 0.5 + seededRandom(seed + 3) * 0.5,
    })
  })

  // Kalshi beams (4 paths with different curvatures)
  const kalshiOffsets = [
    { sy: -25, cy1: -50, cy2: 40, ey: -15 },
    { sy: -5, cy1: -15, cy2: 15, ey: -5 },
    { sy: 10, cy1: 30, cy2: -10, ey: 5 },
    { sy: 20, cy1: 60, cy2: 20, ey: 15 },
  ]

  kalshiOffsets.forEach((off, i) => {
    const sx = kalshiCenter.x + 60
    const sy = kalshiCenter.y + off.sy
    const ex = centralNode.x - 35
    const ey = centralNode.y + off.ey
    const cx1 = sx + (ex - sx) * 0.35
    const cy1 = sy + off.cy1
    const cx2 = sx + (ex - sx) * 0.65
    const cy2 = ey + off.cy2
    const seed = (i + 4) * 137 + 7

    paths.push({
      id: `kalshi-${i}`,
      d: `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${ex} ${ey}`,
      pathLength: 650 + seededRandom(seed) * 100,
      duration: 3.5 + seededRandom(seed + 1) * 2.5,
      delay: seededRandom(seed + 2) * 2,
      opacity: 0.5 + seededRandom(seed + 3) * 0.5,
    })
  })

  return paths
}

function generateParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => {
    const seed = i * 251 + 41
    return {
      id: i,
      x: seededRandom(seed) * 100,
      y: seededRandom(seed + 1) * 100,
      size: seededRandom(seed + 2) * 2 + 1,
      duration: seededRandom(seed + 3) * 15 + 10,
      delay: seededRandom(seed + 4) * 8,
      dx: (seededRandom(seed + 5) - 0.5) * 60,
      dy: (seededRandom(seed + 6) - 0.5) * 40,
      opacity: seededRandom(seed + 7) * 0.3 + 0.1,
    }
  })
}

// ── SVG beam component ──

function ConvergenceBeam({ beam }: { beam: BeamPath }) {
  const pathRef = useRef<SVGPathElement>(null)
  const [length, setLength] = useState(beam.pathLength)

  useEffect(() => {
    if (pathRef.current) {
      setLength(pathRef.current.getTotalLength())
    }
  }, [])

  const dashVisible = 10
  const dashGap = length - dashVisible

  return (
    <g>
      {/* Static faint track */}
      <path
        d={beam.d}
        fill="none"
        stroke="rgba(212,255,43,0.06)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />

      {/* Traveling glow — wide soft blur layer */}
      <motion.path
        ref={pathRef}
        d={beam.d}
        fill="none"
        stroke={`rgba(212,255,43,${beam.opacity * 0.3})`}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`${dashVisible + 4} ${dashGap - 4}`}
        filter="url(#beamGlow)"
        initial={{ strokeDashoffset: 0 }}
        animate={{ strokeDashoffset: -(length + dashVisible) }}
        transition={{
          duration: beam.duration,
          delay: beam.delay,
          repeat: Infinity,
          ease: "linear",
        }}
      />

      {/* Traveling dot — bright core */}
      <motion.path
        d={beam.d}
        fill="none"
        stroke={`rgba(212,255,43,${beam.opacity})`}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={`${dashVisible} ${dashGap}`}
        initial={{ strokeDashoffset: 0 }}
        animate={{ strokeDashoffset: -(length + dashVisible) }}
        transition={{
          duration: beam.duration,
          delay: beam.delay,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    </g>
  )
}

// ── Source node component ──

function SourceNode({
  x,
  y,
  label,
  delay,
}: {
  x: number
  y: number
  label: string
  delay: number
}) {
  return (
    <motion.g
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.8, delay, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {/* Outer glow */}
      <circle
        cx={x}
        cy={y}
        r={42}
        fill="none"
        stroke="rgba(212,255,43,0.08)"
        strokeWidth={1}
      />

      {/* Node background */}
      <rect
        x={x - 36}
        y={y - 22}
        width={72}
        height={44}
        rx={8}
        fill="rgba(212,255,43,0.04)"
        stroke="rgba(212,255,43,0.15)"
        strokeWidth={1}
      />

      {/* Pulsing border */}
      <motion.rect
        x={x - 36}
        y={y - 22}
        width={72}
        height={44}
        rx={8}
        fill="none"
        stroke="rgba(212,255,43,0.2)"
        strokeWidth={1}
        animate={{
          stroke: [
            "rgba(212,255,43,0.1)",
            "rgba(212,255,43,0.25)",
            "rgba(212,255,43,0.1)",
          ],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
          delay: delay + 0.5,
        }}
      />

      {/* Icon placeholder dot */}
      <circle cx={x - 16} cy={y} r={4} fill="rgba(212,255,43,0.4)" />

      {/* Label */}
      <text
        x={x + 4}
        y={y + 1}
        fill="rgba(212,255,43,0.7)"
        fontSize={11}
        fontFamily="'Space Grotesk', sans-serif"
        fontWeight={500}
        dominantBaseline="middle"
      >
        {label}
      </text>
    </motion.g>
  )
}

// ── Central node component ──

function CentralNode({ x, y }: { x: number; y: number }) {
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, delay: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
    >
      {/* Outermost pulsing ring */}
      <motion.circle
        cx={x}
        cy={y}
        r={58}
        fill="none"
        stroke="rgba(212,255,43,0.06)"
        strokeWidth={1}
        animate={{
          r: [58, 64, 58],
          strokeOpacity: [0.06, 0.15, 0.06],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Second ring */}
      <motion.circle
        cx={x}
        cy={y}
        r={48}
        fill="none"
        stroke="rgba(212,255,43,0.1)"
        strokeWidth={1}
        animate={{
          r: [48, 52, 48],
          strokeOpacity: [0.1, 0.2, 0.1],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.5,
        }}
      />

      {/* Glow backdrop */}
      <circle
        cx={x}
        cy={y}
        r={36}
        fill="rgba(212,255,43,0.03)"
        filter="url(#centralGlow)"
      />

      {/* Hexagonal shape */}
      <motion.polygon
        points={hexPoints(x, y, 32)}
        fill="rgba(212,255,43,0.06)"
        stroke="rgba(212,255,43,0.4)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        animate={{
          stroke: [
            "rgba(212,255,43,0.3)",
            "rgba(212,255,43,0.6)",
            "rgba(212,255,43,0.3)",
          ],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Inner hexagon */}
      <polygon
        points={hexPoints(x, y, 22)}
        fill="rgba(212,255,43,0.04)"
        stroke="rgba(212,255,43,0.15)"
        strokeWidth={1}
        strokeLinejoin="round"
      />

      {/* V letter */}
      <text
        x={x}
        y={y + 2}
        fill="#D4FF2B"
        fontSize={22}
        fontFamily="'Space Grotesk', sans-serif"
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        V
      </text>

      {/* Label below */}
      <text
        x={x}
        y={y + 56}
        fill="rgba(212,255,43,0.5)"
        fontSize={10}
        fontFamily="'JetBrains Mono', monospace"
        fontWeight={500}
        textAnchor="middle"
        letterSpacing="0.15em"
      >
        VEZTA
      </text>
    </motion.g>
  )
}

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i - Math.PI / 2
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(" ")
}

// ── Main component ──

export function FeatureConvergence() {
  const beamPaths = useMemo(() => generateBeamPaths(), [])
  const particles = useMemo(() => generateParticles(10), [])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[400px] lg:min-h-[600px] bg-black overflow-hidden rounded-xl">
      {/* Background grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(rgba(212,255,43,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(212,255,43,0.03) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Radial gradient overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_65%_50%,rgba(212,255,43,0.03)_0%,transparent_50%)]" />

      {/* Floating particles */}
      {mounted &&
        particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              background: `rgba(212,255,43,${p.opacity})`,
              boxShadow: `0 0 ${p.size * 3}px rgba(212,255,43,${p.opacity * 0.5})`,
            }}
            animate={{
              x: [0, p.dx, -p.dx * 0.5, p.dx * 0.3, 0],
              y: [0, p.dy, -p.dy * 0.7, p.dy * 0.4, 0],
              opacity: [
                p.opacity,
                p.opacity * 1.5,
                p.opacity * 0.6,
                p.opacity * 1.2,
                p.opacity,
              ],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

      {/* Main SVG */}
      <svg
        viewBox="0 0 860 600"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Beam glow filter */}
          <filter id="beamGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Central node glow */}
          <filter
            id="centralGlow"
            x="-100%"
            y="-100%"
            width="300%"
            height="300%"
          >
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>

        {/* Convergence beams */}
        {mounted && beamPaths.map((beam) => (
          <ConvergenceBeam key={beam.id} beam={beam} />
        ))}

        {/* Source nodes */}
        <SourceNode x={180} y={190} label="Poly" delay={0.1} />
        <SourceNode x={180} y={410} label="Kalshi" delay={0.3} />

        {/* Central Vezta node */}
        <CentralNode x={680} y={300} />
      </svg>

      {/* Edge vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.5)_80%,rgba(0,0,0,0.9)_100%)]" />
    </div>
  )
}
