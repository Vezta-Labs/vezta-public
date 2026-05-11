"use client"

/* eslint-disable react/no-unknown-property */
import { useRef, useMemo, useState, useEffect, useCallback } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { WebGLErrorBoundary } from "@/components/ui/webgl-error-boundary"
import {
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  Vector2,
  Vector3,
  Color,
  AdditiveBlending,
  ShaderMaterial,
  IcosahedronGeometry,
  DoubleSide,
} from "three"
import { Float } from "@react-three/drei"

/* ─── Mouse tracker (shared across scene) ─── */

const mouse = new Vector2(0, 0)
const smoothMouse = new Vector2(0, 0)

/* ─── Custom refractive shader for the central shape ─── */

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;

    // Distort vertices based on time + mouse
    float distort = sin(position.x * 3.0 + uTime * 0.8) * 0.08
                  + sin(position.y * 4.0 + uTime * 0.6) * 0.06
                  + sin(position.z * 2.5 + uTime * 1.0) * 0.05;

    // Mouse influence on distortion
    float mouseInfluence = uMouse.x * 0.05 + uMouse.y * 0.03;
    distort += mouseInfluence;

    vec3 newPosition = position + normal * distort;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    // Fresnel effect for edge glow
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 3.0);

    // Iridescent color shift based on normal + time
    float hueShift = vNormal.x * 0.3 + vNormal.y * 0.2 + uTime * 0.1 + uMouse.x * 0.2;
    vec3 baseColor = vec3(0.831, 1.0, 0.169); // #D4FF2B
    vec3 shiftColor = vec3(0.169, 1.0, 0.831); // teal complement

    vec3 color = mix(baseColor, shiftColor, sin(hueShift) * 0.5 + 0.5);

    // Combine fresnel glow with faint face color
    float faceOpacity = 0.06 + fresnel * 0.5;
    vec3 finalColor = color * (0.3 + fresnel * 0.7);

    gl_FragColor = vec4(finalColor, faceOpacity);
  }
`

/* ─── Central morphing shape ─── */

function CrystalShape() {
  const meshRef = useRef<Mesh>(null)
  const wireRef = useRef<Mesh>(null)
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
    smoothMouse.lerp(mouse, 0.04)

    if (matRef.current) {
      matRef.current.uniforms.uTime.value = t
      matRef.current.uniforms.uMouse.value.copy(smoothMouse)
    }

    if (meshRef.current) {
      // Mouse-driven rotation
      meshRef.current.rotation.y = t * 0.12 + smoothMouse.x * 0.4
      meshRef.current.rotation.x = Math.sin(t * 0.08) * 0.15 + smoothMouse.y * 0.3
    }

    if (wireRef.current) {
      wireRef.current.rotation.y = t * 0.12 + smoothMouse.x * 0.4
      wireRef.current.rotation.x = Math.sin(t * 0.08) * 0.15 + smoothMouse.y * 0.3
    }
  })

  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.2}>
      <group>
        {/* Outer glow sphere */}
        <mesh>
          <sphereGeometry args={[1.2, 32, 32]} />
          <meshBasicMaterial
            color="#D4FF2B"
            transparent
            opacity={0.02}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Main shape with custom shader */}
        <mesh ref={meshRef}>
          <icosahedronGeometry args={[0.85, 3]} />
          <shaderMaterial
            ref={matRef}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            uniforms={uniforms}
            transparent
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Wireframe overlay */}
        <mesh ref={wireRef}>
          <icosahedronGeometry args={[0.87, 2]} />
          <meshBasicMaterial
            color="#D4FF2B"
            wireframe
            transparent
            opacity={0.15}
          />
        </mesh>

        {/* Orbital ring 1 */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.15, 0.006, 16, 80]} />
          <meshBasicMaterial color="#D4FF2B" transparent opacity={0.2} />
        </mesh>

        {/* Orbital ring 2 — tilted */}
        <mesh rotation={[Math.PI / 3, Math.PI / 5, 0]}>
          <torusGeometry args={[1.3, 0.004, 16, 80]} />
          <meshBasicMaterial color="#D4FF2B" transparent opacity={0.1} />
        </mesh>

        {/* Orbital ring 3 */}
        <mesh rotation={[Math.PI / 6, -Math.PI / 3, Math.PI / 4]}>
          <torusGeometry args={[1.45, 0.003, 16, 80]} />
          <meshBasicMaterial color="#D4FF2B" transparent opacity={0.06} />
        </mesh>
      </group>
    </Float>
  )
}

/* ─── Orbiting particles that react to mouse ─── */

function OrbitingParticles({ count = 300 }: { count?: number }) {
  const ref = useRef<any>(null)
  const basePositions = useRef<Float32Array>(null!)

  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      // Distribute on a sphere shell + some scatter
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 1.0 + Math.random() * 1.8
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.8
      pos[i * 3 + 2] = r * Math.cos(phi) * 0.8
    }
    basePositions.current = new Float32Array(pos)
    g.setAttribute("position", new Float32BufferAttribute(pos, 3))
    return g
  }, [count])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    const posAttr = ref.current.geometry.getAttribute("position")
    const base = basePositions.current

    for (let i = 0; i < count; i++) {
      const bx = base[i * 3]
      const by = base[i * 3 + 1]
      const bz = base[i * 3 + 2]

      // Orbit + mouse displacement
      const angle = t * 0.15 + i * 0.01
      const ca = Math.cos(angle)
      const sa = Math.sin(angle)
      const rx = bx * ca - bz * sa
      const rz = bx * sa + bz * ca

      // Mouse attraction
      const mx = smoothMouse.x * 0.3
      const my = smoothMouse.y * 0.3

      posAttr.setXYZ(i, rx + mx * 0.15, by + my * 0.15, rz)
    }
    posAttr.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.02}
        color="#D4FF2B"
        transparent
        opacity={0.5}
        blending={AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ─── Faint grid lines for depth ─── */

function GridLines() {
  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const verts: number[] = []
    const spacing = 0.5
    const extent = 4
    // Horizontal lines
    for (let y = -extent; y <= extent; y += spacing) {
      verts.push(-extent, y, -2, extent, y, -2)
    }
    // Vertical lines
    for (let x = -extent; x <= extent; x += spacing) {
      verts.push(x, -extent, -2, x, extent, -2)
    }
    g.setAttribute("position", new Float32BufferAttribute(new Float32Array(verts), 3))
    return g
  }, [])

  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#D4FF2B" transparent opacity={0.03} />
    </lineSegments>
  )
}

/* ─── Scene ─── */

function ConvergenceScene() {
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

  return (
    <>
      <ambientLight intensity={0.08} />
      <pointLight position={[2, 2, 3]} intensity={0.4} color="#D4FF2B" />
      <pointLight position={[-2, -1, 2]} intensity={0.15} color="#ffffff" />

      <GridLines />
      <CrystalShape />
      <OrbitingParticles />
    </>
  )
}

/* ─── Exported component ─── */

export function FeatureConvergence3D() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="w-full h-full min-h-[600px] bg-black rounded-xl" />
  }

  return (
    <div className="relative w-full h-full min-h-[600px] bg-black overflow-hidden rounded-xl">
      <div className="absolute inset-0">
        <WebGLErrorBoundary>
          <Canvas
            camera={{ position: [0, 0, 3.8], fov: 50 }}
            dpr={[1, 2]}
            gl={{ antialias: true, alpha: true }}
            style={{ width: "100%", height: "100%" }}
          >
            <ConvergenceScene />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      {/* Edge vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.5)_65%,rgba(0,0,0,0.9)_100%)]" />
    </div>
  )
}
