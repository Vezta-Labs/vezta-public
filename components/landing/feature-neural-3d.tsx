"use client"

/* eslint-disable react/no-unknown-property */
import { useRef, useMemo, useState, useEffect, useCallback } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { WebGLErrorBoundary } from "@/components/ui/webgl-error-boundary"
import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector2,
  Vector3,
  AdditiveBlending,
  ShaderMaterial,
  DoubleSide,
  Color,
} from "three"
import { Float } from "@react-three/drei"

/* ─── Shared mouse state ─── */

const mouse = new Vector2(0, 0)
const smoothMouse = new Vector2(0, 0)

/* ─── Seeded random ─── */

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

/* ─── Brain core with custom shader ─── */

const brainVertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;

    float wave = sin(position.x * 5.0 + uTime) * 0.04
               + sin(position.y * 4.0 + uTime * 1.3) * 0.03
               + sin(position.z * 6.0 + uTime * 0.7) * 0.03;

    wave += (uMouse.x + uMouse.y) * 0.02;

    vec3 newPos = position + normal * wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPos, 1.0);
  }
`

const brainFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 2.5);

    vec3 lime = vec3(0.831, 1.0, 0.169);
    vec3 cyan = vec3(0.2, 0.9, 0.8);

    float shift = sin(vNormal.x * 3.0 + uTime * 0.3 + uMouse.x) * 0.5 + 0.5;
    vec3 color = mix(lime, cyan, shift * 0.3);

    float alpha = 0.04 + fresnel * 0.6;
    gl_FragColor = vec4(color * (0.4 + fresnel * 0.6), alpha);
  }
`

function BrainCore() {
  const meshRef = useRef<any>(null)
  const wireRef = useRef<any>(null)
  const matRef = useRef<ShaderMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new Vector2(0, 0) },
    }),
    []
  )

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = t
      matRef.current.uniforms.uMouse.value.copy(smoothMouse)
    }
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.1 + smoothMouse.x * 0.3
      meshRef.current.rotation.x = smoothMouse.y * 0.2
    }
    if (wireRef.current) {
      wireRef.current.rotation.y = t * 0.1 + smoothMouse.x * 0.3
      wireRef.current.rotation.x = smoothMouse.y * 0.2
    }
  })

  return (
    <Float speed={1} rotationIntensity={0.1} floatIntensity={0.15}>
      <group>
        {/* Glow */}
        <mesh>
          <sphereGeometry args={[0.5, 24, 24]} />
          <meshBasicMaterial
            color="#D4FF2B"
            transparent
            opacity={0.025}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Shader core */}
        <mesh ref={meshRef}>
          <icosahedronGeometry args={[0.22, 3]} />
          <shaderMaterial
            ref={matRef}
            vertexShader={brainVertexShader}
            fragmentShader={brainFragmentShader}
            uniforms={uniforms}
            transparent
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Wireframe shell */}
        <mesh ref={wireRef}>
          <icosahedronGeometry args={[0.26, 1]} />
          <meshBasicMaterial color="#D4FF2B" wireframe transparent opacity={0.12} />
        </mesh>

        {/* Rings */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.004, 12, 48]} />
          <meshBasicMaterial color="#D4FF2B" transparent opacity={0.15} />
        </mesh>
        <mesh rotation={[Math.PI / 3, Math.PI / 5, 0]}>
          <torusGeometry args={[0.42, 0.003, 12, 48]} />
          <meshBasicMaterial color="#D4FF2B" transparent opacity={0.08} />
        </mesh>
      </group>
    </Float>
  )
}

/* ─── Swarm particles — react to mouse with attraction/ripple ─── */

function SwarmParticles({ count = 500 }: { count?: number }) {
  const ref = useRef<any>(null)
  const basePositions = useRef<Float32Array>(null!)
  const velocities = useRef<Float32Array>(null!)

  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    const vel = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      // Distribute in a cloud around center
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 0.5 + Math.random() * 2.2
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7
      pos[i * 3 + 2] = r * Math.cos(phi) * 0.7

      vel[i * 3] = 0
      vel[i * 3 + 1] = 0
      vel[i * 3 + 2] = 0
    }

    basePositions.current = new Float32Array(pos)
    velocities.current = vel
    g.setAttribute("position", new Float32BufferAttribute(pos, 3))
    return g
  }, [count])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const posAttr = ref.current.geometry.getAttribute("position")
    const base = basePositions.current
    const vel = velocities.current

    // Mouse influence point in 3D (project mouse onto z=0 plane)
    const mouseX = smoothMouse.x * 2.5
    const mouseY = smoothMouse.y * 1.8

    for (let i = 0; i < count; i++) {
      const bx = base[i * 3]
      const by = base[i * 3 + 1]
      const bz = base[i * 3 + 2]

      // Slow orbit
      const angle = t * 0.06 + i * 0.002
      const ca = Math.cos(angle)
      const sa = Math.sin(angle)
      let x = bx * ca - bz * sa
      let y = by
      let z = bx * sa + bz * ca

      // Mouse attraction / ripple
      const dx = x - mouseX
      const dy = y - mouseY
      const dist = Math.sqrt(dx * dx + dy * dy)
      const force = Math.max(0, 1 - dist / 2.5) * 0.15

      // Attract toward mouse
      vel[i * 3] += -dx * force * 0.02
      vel[i * 3 + 1] += -dy * force * 0.02

      // Damping
      vel[i * 3] *= 0.92
      vel[i * 3 + 1] *= 0.92
      vel[i * 3 + 2] *= 0.92

      x += vel[i * 3]
      y += vel[i * 3 + 1]
      z += vel[i * 3 + 2]

      // Gentle breathing
      const breathe = Math.sin(t * 0.5 + i * 0.1) * 0.02
      x += x * breathe
      y += y * breathe

      posAttr.setXYZ(i, x, y, z)
    }
    posAttr.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.025}
        color="#D4FF2B"
        transparent
        opacity={0.45}
        blending={AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ─── Connection lines between nearby particles (sparse) ─── */

function ConnectionLines({ nodeCount = 25 }: { nodeCount?: number }) {
  const ref = useRef<any>(null)
  const nodesRef = useRef<Vector3[]>([])

  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const nodes: Vector3[] = []

    // Create a subset of fixed nodes for connections
    for (let i = 0; i < nodeCount; i++) {
      const seed = i * 137 + 43
      const theta = seededRandom(seed) * Math.PI * 2
      const phi = Math.acos(2 * seededRandom(seed + 1) - 1)
      const r = 0.6 + seededRandom(seed + 2) * 1.5
      nodes.push(
        new Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta) * 0.7,
          r * Math.cos(phi) * 0.7
        )
      )
    }

    // Build edges for nearby nodes
    const verts: number[] = []
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 1.3) {
          verts.push(nodes[i].x, nodes[i].y, nodes[i].z)
          verts.push(nodes[j].x, nodes[j].y, nodes[j].z)
        }
      }
    }

    nodesRef.current = nodes
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(verts), 3))
    return g
  }, [nodeCount])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const posAttr = ref.current.geometry.getAttribute("position")
    const nodes = nodesRef.current

    // Rotate all connection line vertices with the swarm
    let vi = 0
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 1.3) {
          const angle = t * 0.06 + i * 0.002
          const ca = Math.cos(angle)
          const sa = Math.sin(angle)

          const ax = nodes[i].x * ca - nodes[i].z * sa
          const az = nodes[i].x * sa + nodes[i].z * ca
          posAttr.setXYZ(vi, ax, nodes[i].y, az)
          vi++

          const angle2 = t * 0.06 + j * 0.002
          const ca2 = Math.cos(angle2)
          const sa2 = Math.sin(angle2)
          const bx = nodes[j].x * ca2 - nodes[j].z * sa2
          const bz = nodes[j].x * sa2 + nodes[j].z * ca2
          posAttr.setXYZ(vi, bx, nodes[j].y, bz)
          vi++
        }
      }
    }
    posAttr.needsUpdate = true
  })

  return (
    <lineSegments ref={ref} geometry={geo}>
      <lineBasicMaterial
        color="#D4FF2B"
        transparent
        opacity={0.06}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </lineSegments>
  )
}

/* ─── Signal flash trigger — fires callback to parent for CSS wave ─── */

function SignalFlashTrigger({ onFlash }: { onFlash: () => void }) {
  const cooldown = useRef(3)

  useFrame((_, delta) => {
    cooldown.current -= delta
    if (cooldown.current <= 0) {
      cooldown.current = 3 + Math.random() * 2
      onFlash()
    }
  })

  return null
}

/* ─── Background starfield ─── */

function Starfield({ count = 200 }: { count?: number }) {
  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 3
    }
    g.setAttribute("position", new Float32BufferAttribute(pos, 3))
    return g
  }, [count])

  return (
    <points geometry={geo}>
      <pointsMaterial
        size={0.008}
        color="#D4FF2B"
        transparent
        opacity={0.12}
        blending={AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ─── Scene ─── */

function NeuralScene({ onFlash }: { onFlash: () => void }) {
  const { gl } = useThree()

  useEffect(() => {
    const canvas = gl.domElement
    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    }
    canvas.addEventListener("pointermove", handleMove)
    return () => canvas.removeEventListener("pointermove", handleMove)
  }, [gl])

  useFrame(() => {
    smoothMouse.lerp(mouse, 0.04)
  })

  return (
    <>
      <ambientLight intensity={0.05} />
      <pointLight position={[0, 0, 3]} intensity={0.3} color="#D4FF2B" />
      <pointLight position={[-2, 1, -1]} intensity={0.1} color="#ffffff" />

      <Starfield />
      <ConnectionLines />
      <SwarmParticles />
      <BrainCore />
      <SignalFlashTrigger onFlash={onFlash} />
    </>
  )
}

/* ─── CSS wave ring that expands across the full screen ─── */

function WaveRing({ id, onDone }: { id: number; onDone: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDone(id), 2500)
    return () => clearTimeout(timer)
  }, [id, onDone])

  return (
    <div
      className="absolute rounded-full pointer-events-none"
      style={{
        /* Center on the brain core position (roughly 35% from left, 50% from top in the split layout) */
        left: "35%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        width: 0,
        height: 0,
        border: "1.5px solid rgba(212, 255, 43, 0.2)",
        boxShadow: "0 0 20px rgba(212, 255, 43, 0.08), inset 0 0 20px rgba(212, 255, 43, 0.04)",
        animation: "neural-wave 2.5s ease-out forwards",
      }}
    />
  )
}

/* ─── Exported component ─── */

export function FeatureNeural3D() {
  const [mounted, setMounted] = useState(false)
  const [waves, setWaves] = useState<number[]>([])
  const waveId = useRef(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleFlash = useCallback(() => {
    const id = ++waveId.current
    setWaves((prev) => [...prev, id])
  }, [])

  const removeWave = useCallback((id: number) => {
    setWaves((prev) => prev.filter((w) => w !== id))
  }, [])

  if (!mounted) {
    return <div className="w-full h-full min-h-[600px] bg-black" />
  }

  return (
    <>
      {/* CSS keyframes for the wave — injected once */}
      <style jsx global>{`
        @keyframes neural-wave {
          0% {
            width: 0;
            height: 0;
            opacity: 1;
          }
          100% {
            width: 250vmax;
            height: 250vmax;
            opacity: 0;
          }
        }
      `}</style>

      <div className="relative w-full h-full min-h-[600px] bg-black overflow-visible">
        <div className="absolute inset-0" style={{ overflow: "hidden" }}>
          <WebGLErrorBoundary>
            <Canvas
              camera={{ position: [0, 0, 4], fov: 45 }}
              dpr={[1, 2]}
              gl={{ antialias: true, alpha: true }}
              style={{ width: "100%", height: "100%" }}
            >
              <NeuralScene onFlash={handleFlash} />
            </Canvas>
          </WebGLErrorBoundary>
        </div>

        {/* Vignette */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(0,0,0,0.4)_60%,rgba(0,0,0,0.85)_100%)]" />
      </div>

      {/* Full-screen wave rings — rendered OUTSIDE the overflow-hidden container */}
      {waves.map((id) => (
        <WaveRing key={id} id={id} onDone={removeWave} />
      ))}
    </>
  )
}
