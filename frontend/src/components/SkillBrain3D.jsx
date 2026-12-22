import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  LocateFixed,
  Minus,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import site from '../data/site'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import useWebGL from '../hooks/useWebGL'
import { SceneBoundary } from './OrbFallback'
import { playKeyClick } from './workstation/sound'

function detectSoftwareWebGL() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return true
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER
    const gpu = String(gl.getParameter(param) || '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)
  } catch {
    return false
  }
}

const SECTION_META = {
  all: {
    id: 'all',
    label: 'Full Brain',
    lobeName: 'Whole Cerebrum',
    accent: '#d8b56f',
    badgeClass: 'border-[#d8b56f]/45 bg-[#d8b56f]/15 text-[#f4ebd5]',
    camPos: [0.35, 1.55, 6.2],
    target: [0, 0.15, 0],
  },
  frontend: {
    id: 'frontend',
    label: site.skills.frontend.title,
    lobeName: 'Frontal Cortex (UI & Craft)',
    accent: '#d8b56f',
    badgeClass: 'border-[#d8b56f]/50 bg-[#d8b56f]/15 text-[#f4ebd5]',
    hubPos: [-0.72, 0.52, 0.98],
    camPos: [-2.85, 1.45, 4.35],
    target: [-0.65, 0.35, 0.78],
  },
  backend: {
    id: 'backend',
    label: site.skills.backend.title,
    lobeName: 'Parietal-Temporal Cortex (Logic)',
    accent: '#60a5fa',
    badgeClass: 'border-sky-400/50 bg-sky-400/15 text-sky-100',
    hubPos: [0.85, 0.58, 0.15],
    camPos: [3.6, 1.6, 3.1],
    target: [0.72, 0.35, 0.08],
  },
  tools: {
    id: 'tools',
    label: site.skills.tools.title,
    lobeName: 'Occipital & Memory Cortex (Data)',
    accent: '#34d399',
    badgeClass: 'border-emerald-400/50 bg-emerald-400/15 text-emerald-100',
    hubPos: [-0.15, -0.05, -1.08],
    camPos: [-1.85, 1.15, -4.65],
    target: [-0.08, 0.02, -0.95],
  },
}

// Anatomical cortical coordinates around the 3D brain lobes for all 15 skills
const SKILL_BRAIN_COORDS = {
  // Frontend (5) — Frontal Lobe & Left Prefrontal Cortex
  HTML: [-1.18, 0.72, 1.25],
  CSS: [-1.52, 0.18, 0.78],
  JavaScript: [-0.46, 1.18, 1.12],
  React: [-0.52, 0.44, 1.66],
  'Tailwind CSS': [-1.05, -0.18, 1.38],

  // Backend (4) — Right Parietal & Temporal Logic Cortex
  Python: [0.92, 1.18, 0.52],
  Django: [1.56, 0.56, 0.15],
  'Django REST Framework': [1.38, -0.08, 0.78],
  'REST APIs': [1.32, 0.28, -0.68],

  // Database and Tools (6) — Occipital Lobe & Cerebellum Long-Term Memory
  PostgreSQL: [0.68, 0.88, -1.28],
  MySQL: [-0.72, 0.84, -1.32],
  SQLite: [0.05, 0.24, -1.68],
  Git: [-1.16, 0.12, -1.05],
  GitHub: [0.84, -0.58, -1.24],
  Postman: [-0.82, -0.62, -1.18],
}

export const ALL_BRAIN_SKILLS = [
  ...site.skills.frontend.items.map((item) => ({
    ...item,
    sectionId: 'frontend',
    sectionTitle: site.skills.frontend.title,
    lobeName: SECTION_META.frontend.lobeName,
    accent: SECTION_META.frontend.accent,
    coords: SKILL_BRAIN_COORDS[item.name] || [-0.8, 0.5, 1.2],
    hubPos: SECTION_META.frontend.hubPos,
  })),
  ...site.skills.backend.items.map((item) => ({
    ...item,
    sectionId: 'backend',
    sectionTitle: site.skills.backend.title,
    lobeName: SECTION_META.backend.lobeName,
    accent: SECTION_META.backend.accent,
    coords: SKILL_BRAIN_COORDS[item.name] || [1.2, 0.5, 0.2],
    hubPos: SECTION_META.backend.hubPos,
  })),
  ...site.skills.tools.items.map((item) => ({
    ...item,
    sectionId: 'tools',
    sectionTitle: site.skills.tools.title,
    lobeName: SECTION_META.tools.lobeName,
    accent: SECTION_META.tools.accent,
    coords: SKILL_BRAIN_COORDS[item.name] || [0, 0.2, -1.4],
    hubPos: SECTION_META.tools.hubPos,
  })),
]

// Procedural anatomical cerebral hemisphere with realistic gyri/sulci cortical folds
function createBrainHemisphereGeometry(side = -1) {
  const geom = new THREE.SphereGeometry(1, 76, 56)
  const pos = geom.attributes.position
  const v = new THREE.Vector3()

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i)
    const nx = v.x
    const ny = v.y
    const nz = v.z

    // Compress inner wall to create crisp longitudinal fissure between Left & Right hemispheres
    let x = nx
    if (side < 0 && x > 0) x *= 0.14
    if (side > 0 && x < 0) x *= 0.14

    // Anatomical cerebrum proportions: elongated front-to-back, rounded crown, slight flat ventral base
    x = x * 0.92 + side * 0.56
    let y = ny * 0.98
    if (y < -0.2) {
      y *= 0.68
    }
    const z = nz * 1.48

    // Temporal lobe lateral flare along sides/middle-lower region
    const temporalMask = Math.exp(-Math.pow((nz - 0.08) * 2.1, 2) - Math.pow((ny + 0.35) * 2.4, 2))
    x += side * temporalMask * 0.24

    // Multi-frequency gyri & sulci cortical ridges (rounded crowns + deep folds)
    const f1 = Math.sin(x * 7.8 + Math.cos(z * 4.9) * 1.6 + y * 5.2)
    const f2 = Math.cos(y * 9.4 - Math.sin(x * 6.4) * 1.4 + z * 6.8)
    const f3 = Math.sin((x + z) * 12.2 + y * 10.5)
    const ridge = (1 - Math.abs(f1)) * 0.55 + (1 - Math.abs(f2)) * 0.32 + f3 * 0.13

    // Keep medial fissure seam clean and push folds outward radially
    const outerMask = Math.min(1, Math.abs(x - side * 0.04) * 3.2)
    const disp = (ridge - 0.42) * 0.115 * outerMask

    const radialLen = Math.hypot(x - side * 0.45, y, z * 0.72) || 1
    x += ((x - side * 0.45) / radialLen) * disp
    y += (y / radialLen) * disp
    const zOut = z + ((z * 0.72) / radialLen) * disp

    pos.setXYZ(i, x, y + 0.22, zOut)
  }

  geom.computeVertexNormals()
  return geom
}

// Sculpted Cerebellum lobe with horizontal folia striations
function createCerebellumGeometry(side = -1) {
  const geom = new THREE.SphereGeometry(0.46, 44, 32)
  const pos = geom.attributes.position
  const v = new THREE.Vector3()

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i)
    const folia = Math.sin(v.y * 36.0 + v.z * 6.0) * 0.022
    const x = v.x * 1.05 + side * 0.36 + Math.sign(v.x) * folia * 0.4
    const y = v.y * 0.72 - 0.62 + folia * 0.3
    const z = v.z * 0.88 - 0.96 + folia
    pos.setXYZ(i, x, y, z)
  }

  geom.computeVertexNormals()
  return geom
}

function createNeuronLabelTexture(name, language, accent, active) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 144
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const pad = 12
  const w = canvas.width - pad * 2
  const h = canvas.height - pad * 2

  ctx.fillStyle = active ? 'rgba(17, 24, 39, 0.95)' : 'rgba(9, 13, 21, 0.88)'
  ctx.strokeStyle = active ? accent : 'rgba(255, 255, 255, 0.24)'
  ctx.lineWidth = active ? 5 : 2.5
  ctx.beginPath()
  ctx.roundRect(pad, pad, w, h, 24)
  ctx.fill()
  ctx.stroke()

  // Synapse node core indicator inside texture
  ctx.beginPath()
  ctx.arc(48, canvas.height / 2, 11, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()

  // Skill name
  ctx.fillStyle = '#f8f5ec'
  ctx.font = '700 31px Manrope, system-ui, -apple-system, sans-serif'
  ctx.textBaseline = 'middle'
  const displayName = name.length > 19 ? `${name.slice(0, 17)}...` : name
  ctx.fillText(displayName, 76, canvas.height / 2 - 12)

  // Language subtext
  ctx.fillStyle = accent
  ctx.font = '600 19px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(String(language || 'skill').toUpperCase(), 76, canvas.height / 2 + 23)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function BrainEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.9
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function NeuralAxon({ start, end, color, highlighted, speed = 0.55, reducedMotion, bow = 0.22 }) {
  const pulseRef = useRef(null)

  const { curve, geometry } = useMemo(() => {
    const p0 = new THREE.Vector3(start[0], start[1], start[2])
    const p2 = new THREE.Vector3(end[0], end[1], end[2])
    const mid = p0.clone().lerp(p2, 0.5)
    // Bow outward slightly along radial direction so axons flow smoothly through white matter & cortex
    const radial = mid.clone().normalize()
    mid.addScaledVector(radial, bow)
    const c = new THREE.QuadraticBezierCurve3(p0, mid, p2)
    const geom = new THREE.TubeGeometry(c, 28, highlighted ? 0.019 : 0.011, 8, false)
    return { curve: c, geometry: geom }
  }, [start, end, highlighted, bow])

  useEffect(() => () => geometry.dispose(), [geometry])

  const tmpPos = useMemo(() => new THREE.Vector3(), [])

  useFrame((state) => {
    if (!pulseRef.current || reducedMotion) return
    const t = (state.clock.elapsedTime * speed) % 1
    curve.getPoint(t, tmpPos)
    pulseRef.current.position.copy(tmpPos)
  })

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={highlighted ? 1.45 : 0.38}
          transparent
          opacity={highlighted ? 0.92 : 0.44}
          roughness={0.28}
          metalness={0.35}
        />
      </mesh>
      {!reducedMotion && highlighted ? (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[0.042, 12, 12]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={color}
            emissiveIntensity={2.6}
            roughness={0.1}
          />
        </mesh>
      ) : null}
    </group>
  )
}

function SkillNeuronNode({
  skill,
  isSelected,
  isDimmed,
  reducedMotion,
  onSelect,
  index,
}) {
  const somaRef = useRef(null)
  const haloRef = useRef(null)
  const [hovered, setHovered] = useState(false)

  const labelTex = useMemo(
    () => createNeuronLabelTexture(skill.name, skill.language, skill.accent, isSelected || hovered),
    [skill.name, skill.language, skill.accent, isSelected, hovered],
  )

  useEffect(() => () => labelTex.dispose(), [labelTex])

  const { normalOffset } = useMemo(() => {
    const dir = new THREE.Vector3(skill.coords[0], skill.coords[1], skill.coords[2]).normalize()
    return { normalOffset: [dir.x * 0.28, dir.y * 0.28 + 0.14, dir.z * 0.28] }
  }, [skill.coords])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const active = isSelected || hovered
    if (somaRef.current) {
      const pulse = reducedMotion
        ? 1
        : (active ? 1.32 : isDimmed ? 0.8 : 1.0) + Math.sin(t * 3.1 + index * 0.7) * 0.08
      const next = THREE.MathUtils.damp(somaRef.current.scale.x, pulse, 8, delta)
      somaRef.current.scale.setScalar(next)
    }
    if (haloRef.current && !reducedMotion) {
      haloRef.current.rotation.z += delta * (active ? 1.9 : 0.65)
      haloRef.current.rotation.x += delta * 0.35
    }
  })

  const [x, y, z] = skill.coords

  return (
    <group
      position={[x, y, z]}
      onClick={(e) => {
        e.stopPropagation()
        onSelect(skill)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      {/* Synaptic soma nucleus */}
      <mesh ref={somaRef}>
        <icosahedronGeometry args={[0.105, 1]} />
        <meshPhysicalMaterial
          color={isSelected ? '#fff6dd' : skill.accent}
          emissive={skill.accent}
          emissiveIntensity={isSelected ? 2.1 : hovered ? 1.4 : isDimmed ? 0.22 : 0.85}
          metalness={0.35}
          roughness={0.14}
          clearcoat={1}
        />
      </mesh>

      {/* Rotating dendrite collar ring */}
      <mesh ref={haloRef}>
        <torusGeometry args={[0.17, 0.014, 10, 32]} />
        <meshStandardMaterial
          color={skill.accent}
          emissive={skill.accent}
          emissiveIntensity={isSelected ? 1.6 : hovered ? 1.1 : isDimmed ? 0.15 : 0.55}
          transparent
          opacity={isDimmed ? 0.35 : 0.9}
        />
      </mesh>

      {/* Floating neural plaque outward from cortex surface */}
      <sprite
        position={normalOffset}
        scale={isSelected || hovered ? [1.22, 0.34, 1] : [1.0, 0.28, 1]}
      >
        <spriteMaterial
          map={labelTex}
          transparent
          opacity={isDimmed ? 0.38 : 1}
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}

function BrainCameraRig({ controlsRef, flightGoal, isFlyingRef }) {
  const { camera } = useThree()
  const goalPos = useMemo(() => new THREE.Vector3(), [])
  const goalTarget = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls || !isFlyingRef.current || !flightGoal) return

    goalPos.set(flightGoal.camPos[0], flightGoal.camPos[1], flightGoal.camPos[2])
    goalTarget.set(flightGoal.target[0], flightGoal.target[1], flightGoal.target[2])

    const speed = 4.6
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goalPos.x, speed, delta)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goalPos.y, speed, delta)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goalPos.z, speed, delta)

    controls.target.x = THREE.MathUtils.damp(controls.target.x, goalTarget.x, speed, delta)
    controls.target.y = THREE.MathUtils.damp(controls.target.y, goalTarget.y, speed, delta)
    controls.target.z = THREE.MathUtils.damp(controls.target.z, goalTarget.z, speed, delta)
    controls.update()

    if (
      camera.position.distanceTo(goalPos) < 0.035 &&
      controls.target.distanceTo(goalTarget) < 0.035
    ) {
      isFlyingRef.current = false
    }
  })

  return null
}

function BrainWorldScene({
  activeSection,
  selectedSkill,
  xrayMode,
  onSelectSection,
  onSelectSkill,
  flightGoal,
  isFlyingRef,
  autoRotate,
  reducedMotion,
  zoomCommand,
  onZoomHandled,
}) {
  const controlsRef = useRef(null)
  const brainPulseRef = useRef(null)
  const orbitRingRef = useRef(null)
  const { camera } = useThree()

  const { leftHemi, rightHemi, leftCereb, rightCereb, stemCurveGeom } = useMemo(() => {
    const lh = createBrainHemisphereGeometry(-1)
    const rh = createBrainHemisphereGeometry(1)
    const lc = createCerebellumGeometry(-1)
    const rc = createCerebellumGeometry(1)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.05, -0.15),
      new THREE.Vector3(0, -0.62, -0.34),
      new THREE.Vector3(0, -1.32, -0.42),
    ])
    const sg = new THREE.TubeGeometry(stemCurve, 24, 0.22, 16, false)
    return { leftHemi: lh, rightHemi: rh, leftCereb: lc, rightCereb: rc, stemCurveGeom: sg }
  }, [])

  useEffect(() => {
    return () => {
      leftHemi.dispose()
      rightHemi.dispose()
      leftCereb.dispose()
      rightCereb.dispose()
      stemCurveGeom.dispose()
    }
  }, [leftHemi, rightHemi, leftCereb, rightCereb, stemCurveGeom])

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return
    isFlyingRef.current = false
    const offset = camera.position.clone().sub(controlsRef.current.target)
    const nextDist = THREE.MathUtils.clamp(offset.length() * zoomCommand.factor, 2.75, 9.5)
    offset.setLength(nextDist)
    camera.position.copy(controlsRef.current.target).add(offset)
    controlsRef.current.update()
    onZoomHandled()
  }, [zoomCommand, camera, isFlyingRef, onZoomHandled])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    if (brainPulseRef.current && !reducedMotion) {
      brainPulseRef.current.position.y = Math.sin(t * 1.15) * 0.035
    }
    if (orbitRingRef.current && !reducedMotion) {
      orbitRingRef.current.rotation.z += delta * 0.22
    }
  })

  const dimFilter = activeSection !== 'all'
  const activeAccent = (SECTION_META[activeSection] || SECTION_META.all).accent

  // Cortex appearance responds to Solid vs X-Ray Neural inspection mode
  const cortexOpacity = xrayMode ? 0.24 : 0.94

  return (
    <>
      <color attach="background" args={['#060911']} />
      <fog attach="fog" args={['#060911', 9, 22]} />

      <BrainEnvironment />

      <ambientLight intensity={0.44} />
      <directionalLight position={[5, 8, 5]} intensity={1.55} color="#fff2d6" />
      <directionalLight position={[-6, 4, -5]} intensity={0.85} color="#5ea7ff" />
      <pointLight position={[0, 0.35, 0]} intensity={2.1} distance={6.5} color={activeAccent} />

      {/* Machined studio neural-scan pedestal */}
      <group position={[0, -1.52, -0.35]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[1.38, 1.56, 0.16, 48]} />
          <meshStandardMaterial color="#101521" metalness={0.86} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.15, 1.24, 64]} />
          <meshBasicMaterial color={activeAccent} transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Subtle orbiting telemetry scanner ring around cerebrum */}
      <mesh ref={orbitRingRef} position={[0, 0.15, 0]} rotation={[Math.PI * 0.44, 0.18, 0]}>
        <torusGeometry args={[2.18, 0.01, 10, 96]} />
        <meshBasicMaterial color="#d8b56f" transparent opacity={0.24} />
      </mesh>

      {/* Sculpted 3D Anatomical Brain Assembly */}
      <group ref={brainPulseRef}>
        {/* Left & Right Cerebral Hemispheres */}
        <mesh geometry={leftHemi}>
          <meshPhysicalMaterial
            color="#172235"
            emissive={activeSection === 'frontend' ? '#d8b56f' : '#1e3a5f'}
            emissiveIntensity={activeSection === 'frontend' ? 0.18 : 0.08}
            roughness={0.34}
            metalness={0.22}
            clearcoat={0.65}
            clearcoatRoughness={0.24}
            transparent={xrayMode}
            opacity={cortexOpacity}
            depthWrite={!xrayMode}
          />
        </mesh>
        <mesh geometry={rightHemi}>
          <meshPhysicalMaterial
            color="#172235"
            emissive={activeSection === 'backend' ? '#60a5fa' : '#1e3a5f'}
            emissiveIntensity={activeSection === 'backend' ? 0.2 : 0.08}
            roughness={0.34}
            metalness={0.22}
            clearcoat={0.65}
            clearcoatRoughness={0.24}
            transparent={xrayMode}
            opacity={cortexOpacity}
            depthWrite={!xrayMode}
          />
        </mesh>

        {/* Subtle cortical sulcus wireframe scan trace */}
        <mesh geometry={leftHemi} scale={1.004}>
          <meshBasicMaterial color="#60a5fa" wireframe transparent opacity={xrayMode ? 0.16 : 0.055} />
        </mesh>
        <mesh geometry={rightHemi} scale={1.004}>
          <meshBasicMaterial color="#d8b56f" wireframe transparent opacity={xrayMode ? 0.16 : 0.055} />
        </mesh>

        {/* Twin Cerebellum Memory Lobes */}
        <mesh geometry={leftCereb}>
          <meshPhysicalMaterial
            color="#14212e"
            emissive={activeSection === 'tools' ? '#34d399' : '#0f2933'}
            emissiveIntensity={activeSection === 'tools' ? 0.28 : 0.1}
            roughness={0.38}
            metalness={0.24}
            clearcoat={0.5}
            transparent={xrayMode}
            opacity={cortexOpacity}
            depthWrite={!xrayMode}
          />
        </mesh>
        <mesh geometry={rightCereb}>
          <meshPhysicalMaterial
            color="#14212e"
            emissive={activeSection === 'tools' ? '#34d399' : '#0f2933'}
            emissiveIntensity={activeSection === 'tools' ? 0.28 : 0.1}
            roughness={0.38}
            metalness={0.24}
            clearcoat={0.5}
            transparent={xrayMode}
            opacity={cortexOpacity}
            depthWrite={!xrayMode}
          />
        </mesh>

        {/* Brainstem & Corpus Callosum Central Thalamus Core */}
        <mesh geometry={stemCurveGeom}>
          <meshStandardMaterial
            color="#151b26"
            roughness={0.42}
            metalness={0.45}
            transparent={xrayMode}
            opacity={xrayMode ? 0.45 : 1}
          />
        </mesh>

        {/* Glowing Inner Thalamus Hub (click to reset to full brain view) */}
        <group
          position={[0, 0.22, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onSelectSection('all')
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = ''
          }}
        >
          <mesh>
            <octahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial
              color="#fff1cf"
              emissive="#d8b56f"
              emissiveIntensity={1.6}
              roughness={0.15}
            />
          </mesh>
        </group>

        {/* 3 Lobe Neural Relays */}
        {(['frontend', 'backend', 'tools']).map((secId) => {
          const meta = SECTION_META[secId]
          const isFocused = activeSection === secId
          return (
            <group
              key={`lobe-hub-${secId}`}
              position={meta.hubPos}
              onClick={(e) => {
                e.stopPropagation()
                onSelectSection(secId)
              }}
              onPointerOver={() => {
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                document.body.style.cursor = ''
              }}
            >
              <mesh>
                <sphereGeometry args={[0.11, 16, 16]} />
                <meshStandardMaterial
                  color={meta.accent}
                  emissive={meta.accent}
                  emissiveIntensity={isFocused ? 2.2 : 0.9}
                />
              </mesh>
            </group>
          )
        })}

        {/* Internal Corpus Callosum & Thalamus -> Lobe Tracts */}
        {(['frontend', 'backend', 'tools']).map((secId) => {
          const meta = SECTION_META[secId]
          const highlighted = activeSection === 'all' || activeSection === secId
          return (
            <NeuralAxon
              key={`core-tract-${secId}`}
              start={[0, 0.22, 0]}
              end={meta.hubPos}
              color={meta.accent}
              highlighted={highlighted}
              speed={0.42}
              reducedMotion={reducedMotion}
              bow={0.08}
            />
          )
        })}

        {/* Lobe Hub -> All 15 Cortical Skill Neurons */}
        {ALL_BRAIN_SKILLS.map((skill) => {
          const highlighted =
            selectedSkill?.name === skill.name || activeSection === skill.sectionId
          return (
            <NeuralAxon
              key={`axon-${skill.name}`}
              start={skill.hubPos}
              end={skill.coords}
              color={skill.accent}
              highlighted={highlighted}
              speed={0.62}
              reducedMotion={reducedMotion}
              bow={0.18}
            />
          )
        })}

        {/* All 15 Interactive 3D Skill Neurons on Brain Surface */}
        {ALL_BRAIN_SKILLS.map((skill, idx) => {
          const isSelected = selectedSkill?.name === skill.name
          const isDimmed =
            (dimFilter && skill.sectionId !== activeSection) ||
            (Boolean(selectedSkill) && !isSelected && activeSection === 'all')
          return (
            <SkillNeuronNode
              key={skill.name}
              skill={skill}
              isSelected={isSelected}
              isDimmed={isDimmed}
              reducedMotion={reducedMotion}
              onSelect={onSelectSkill}
              index={idx}
            />
          )
        })}
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        enablePan={false}
        minDistance={2.8}
        maxDistance={9.2}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI * 0.78}
        autoRotate={autoRotate && !reducedMotion && !selectedSkill && activeSection === 'all'}
        autoRotateSpeed={0.5}
        onStart={() => {
          isFlyingRef.current = false
        }}
      />

      <BrainCameraRig
        controlsRef={controlsRef}
        flightGoal={flightGoal}
        isFlyingRef={isFlyingRef}
      />
    </>
  )
}

function computeNeuronFlight(skill) {
  const [x, y, z] = skill.coords
  const radial = new THREE.Vector3(x, y * 0.65 + 0.35, z).normalize()
  const camDist = 3.85
  return {
    camPos: [radial.x * camDist, Math.max(-0.4, radial.y * camDist + 0.35), radial.z * camDist],
    target: [x * 0.48, y * 0.48 + 0.12, z * 0.48],
    stamp: Date.now(),
  }
}

export default function SkillBrain3D({
  selectedSkillName,
  onSelectSkillExternal,
  onOpenSkillCode,
}) {
  const webglSupported = useWebGL()
  const reducedMotion = usePrefersReducedMotion()
  const containerRef = useRef(null)
  const isFlyingRef = useRef(false)
  const [inView, setInView] = useState(false)
  const [isSoftwareGl] = useState(detectSoftwareWebGL)
  const [contextLost, setContextLost] = useState(false)
  const [activeSection, setActiveSection] = useState('all')
  const [xrayMode, setXrayMode] = useState(false)
  const [selectedSkill, setSelectedSkill] = useState(ALL_BRAIN_SKILLS[3]) // React default highlight
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [zoomCommand, setZoomCommand] = useState(null)
  const [flightGoal, setFlightGoal] = useState(() => ({
    camPos: SECTION_META.all.camPos,
    target: SECTION_META.all.target,
    stamp: 0,
  }))

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '320px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!selectedSkillName) return
    const found = ALL_BRAIN_SKILLS.find((s) => s.name === selectedSkillName)
    if (!found) return
    setSelectedSkill(found)
    setActiveSection(found.sectionId)
    isFlyingRef.current = true
    setFlightGoal(computeNeuronFlight(found))
  }, [selectedSkillName])

  const flyToSection = useCallback((sectionId) => {
    playKeyClick({ isEnter: false, variant: 'soft' })
    setActiveSection(sectionId)
    const meta = SECTION_META[sectionId] || SECTION_META.all
    if (sectionId === 'all') {
      setSelectedSkill(null)
    } else {
      const firstInSec = ALL_BRAIN_SKILLS.find((s) => s.sectionId === sectionId)
      if (firstInSec) setSelectedSkill(firstInSec)
    }
    isFlyingRef.current = true
    setFlightGoal({ camPos: meta.camPos, target: meta.target, stamp: Date.now() })
  }, [])

  const flyToSkill = useCallback(
    (skill) => {
      playKeyClick({ isEnter: false, variant: 'key' })
      setSelectedSkill(skill)
      setActiveSection(skill.sectionId)
      setSearchQuery('')
      setSearchFocused(false)
      isFlyingRef.current = true
      setFlightGoal(computeNeuronFlight(skill))
      onSelectSkillExternal?.(skill)
    },
    [onSelectSkillExternal],
  )

  const stepSkill = useCallback(
    (direction) => {
      const currentIdx = selectedSkill
        ? ALL_BRAIN_SKILLS.findIndex((s) => s.name === selectedSkill.name)
        : -1
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + direction + ALL_BRAIN_SKILLS.length) % ALL_BRAIN_SKILLS.length
      flyToSkill(ALL_BRAIN_SKILLS[nextIdx])
    },
    [selectedSkill, flyToSkill],
  )

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return ALL_BRAIN_SKILLS
    return ALL_BRAIN_SKILLS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.sectionTitle.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q),
    )
  }, [searchQuery])

  const activeMeta = SECTION_META[activeSection] || SECTION_META.all
  const currentIndex = selectedSkill
    ? ALL_BRAIN_SKILLS.findIndex((s) => s.name === selectedSkill.name) + 1
    : 0

  return (
    <div
      id="skill-brain-3d"
      ref={containerRef}
      className="mt-8 overflow-hidden rounded-[1.75rem] border border-stone-300/80 bg-[#070a12] text-white shadow-[0_26px_64px_-26px_rgba(0,0,0,0.68)] dark:border-[#c6a86b]/25"
    >
      {/* Top Neural Cortex Navigation, X-Ray Toggle & Search Bar */}
      <div className="flex flex-col gap-3 border-b border-white/10 bg-[#0e131e] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="3D Brain cortex sections">
          {(['all', 'frontend', 'backend', 'tools']).map((secId) => {
            const meta = SECTION_META[secId]
            const active = activeSection === secId
            const count =
              secId === 'all' ? ALL_BRAIN_SKILLS.length : site.skills[secId].items.length
            return (
              <button
                key={secId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => flyToSection(secId)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border-[#d8b56f] bg-[#d8b56f]/20 text-[#fff3d6]'
                    : 'border-white/10 bg-[#151b28] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                  aria-hidden="true"
                />
                <span>{meta.label}</span>
                <span className="font-mono text-[11px] opacity-75">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Solid Cortex / Neural X-Ray Mode Switcher */}
          <button
            type="button"
            onClick={() => {
              playKeyClick({ isEnter: false, variant: 'soft' })
              setXrayMode((v) => !v)
            }}
            aria-pressed={xrayMode}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              xrayMode
                ? 'border-[#d8b56f] bg-[#d8b56f] text-[#120f08]'
                : 'border-white/15 bg-[#090c12] text-slate-200 hover:border-[#d8b56f]/60'
            }`}
          >
            <Eye size={14} aria-hidden="true" />
            <span>{xrayMode ? 'X-Ray Axons' : 'Neural X-Ray'}</span>
          </button>

          {/* Skill Neuron Search */}
          <div className="relative w-full sm:w-64">
            <div className="relative flex items-center">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchMatches.length > 0) {
                    e.preventDefault()
                    flyToSkill(searchMatches[0])
                  }
                }}
                placeholder="Find skill in 3D brain..."
                aria-label="Search skill neuron in 3D brain"
                className="w-full rounded-xl border border-white/15 bg-[#090c12] py-2 pl-9 pr-8 text-xs text-white placeholder:text-slate-400 focus:border-[#d8b56f] focus:outline-none sm:text-sm"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 text-slate-400 hover:text-white"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {searchFocused ? (
              <ul
                className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#c6a86b]/30 bg-[#101521] p-1.5 shadow-2xl"
                role="listbox"
                aria-label="Matching skill neurons"
              >
                {searchMatches.length > 0 ? (
                  searchMatches.map((skill) => (
                    <li key={skill.name}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          flyToSkill(skill)
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-slate-200 transition hover:bg-white/10"
                      >
                        <span className="flex items-center gap-2 font-medium text-white">
                          <Sparkles
                            size={13}
                            style={{ color: skill.accent }}
                            aria-hidden="true"
                          />
                          {skill.name}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-slate-400">
                          {skill.sectionTitle}
                        </span>
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-2 text-xs text-slate-400">No matching skill found.</li>
                )}
              </ul>
            ) : null}
          </div>
        </div>
      </div>

      {/* Interactive 3D Neural Brain Viewport */}
      <div className="relative h-[390px] w-full sm:h-[465px] lg:h-[510px]">
        {webglSupported && !contextLost ? (
          <SceneBoundary
            fallback={
              <Interactive2DBrainFallback
                activeSection={activeSection}
                selectedSkill={selectedSkill}
                onSelectSection={flyToSection}
                onSelectSkill={flyToSkill}
              />
            }
          >
            <Canvas
              frameloop={inView ? 'always' : 'demand'}
              dpr={isSoftwareGl ? 1 : [1, 1.75]}
              camera={{
                position: SECTION_META.all.camPos,
                fov: 42,
                near: 0.1,
                far: 50,
              }}
              gl={{
                antialias: !isSoftwareGl,
                powerPreference: 'high-performance',
              }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping
                gl.toneMappingExposure = 1.12
                gl.domElement.addEventListener(
                  'webglcontextlost',
                  (e) => {
                    e.preventDefault()
                    setContextLost(true)
                  },
                  { once: true },
                )
              }}
            >
              <BrainWorldScene
                activeSection={activeSection}
                selectedSkill={selectedSkill}
                xrayMode={xrayMode}
                onSelectSection={flyToSection}
                onSelectSkill={flyToSkill}
                flightGoal={flightGoal}
                isFlyingRef={isFlyingRef}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                zoomCommand={zoomCommand}
                onZoomHandled={() => setZoomCommand(null)}
              />
            </Canvas>
          </SceneBoundary>
        ) : (
          <Interactive2DBrainFallback
            activeSection={activeSection}
            selectedSkill={selectedSkill}
            onSelectSection={flyToSection}
            onSelectSkill={flyToSkill}
          />
        )}

        {/* Solid/Translucent Cortical Region Label (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 sm:left-4 sm:top-4">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#090d16]/90 px-3 py-1.5 text-xs font-medium text-slate-200 shadow-lg">
            <Brain size={14} style={{ color: activeMeta.accent }} aria-hidden="true" />
            <span>{activeMeta.lobeName}</span>
            <span className="text-slate-500">/</span>
            <span className="font-mono text-[11px] text-[#e5c47c]">
              {ALL_BRAIN_SKILLS.length} SYNAPSES
            </span>
          </div>
        </div>

        {/* Bottom-Right 3D Brain Camera HUD */}
        {webglSupported && !contextLost ? (
          <div
            className="absolute bottom-3 right-3 flex flex-col gap-1.5 sm:bottom-4 sm:right-4"
            role="group"
            aria-label="3D brain camera controls"
          >
            <button
              type="button"
              onClick={() => {
                playKeyClick({ isEnter: false, variant: 'soft' })
                setZoomCommand({ factor: 0.78, t: Date.now() })
              }}
              aria-label="Zoom in 3D brain"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0d121d]/92 text-slate-100 shadow-lg transition hover:border-[#d8b56f] hover:text-[#f4ebd5]"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playKeyClick({ isEnter: false, variant: 'soft' })
                setZoomCommand({ factor: 1.26, t: Date.now() })
              }}
              aria-label="Zoom out 3D brain"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0d121d]/92 text-slate-100 shadow-lg transition hover:border-[#d8b56f] hover:text-[#f4ebd5]"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                playKeyClick({ isEnter: false, variant: 'soft' })
                setAutoRotate((v) => !v)
              }}
              aria-pressed={autoRotate}
              aria-label={autoRotate ? 'Pause brain rotation' : 'Resume brain rotation'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg transition ${
                autoRotate
                  ? 'border-[#d8b56f]/70 bg-[#1a1610]/92 text-[#f4ebd5]'
                  : 'border-white/15 bg-[#0d121d]/92 text-slate-300 hover:text-white'
              }`}
            >
              <RotateCw size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => flyToSection('all')}
              aria-label="Reset 3D brain overview"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0d121d]/92 text-slate-100 shadow-lg transition hover:border-[#d8b56f] hover:text-[#f4ebd5]"
            >
              <LocateFixed size={15} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Synaptic Skill Strip & Live Code Preview Bar */}
      <div className="border-t border-white/10 bg-[#0b1019] px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-3.5">
          {ALL_BRAIN_SKILLS.map((skill) => {
            const isSelected = selectedSkill?.name === skill.name
            const inActiveGroup = activeSection === 'all' || skill.sectionId === activeSection
            return (
              <button
                key={skill.name}
                type="button"
                onClick={() => flyToSkill(skill)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isSelected
                    ? 'border-[#d8b56f] bg-[#d8b56f]/20 text-[#fff3d6]'
                    : inActiveGroup
                      ? 'border-white/10 bg-[#141a26] text-slate-200 hover:border-white/25 hover:text-white'
                      : 'border-white/5 bg-[#0f141e] text-slate-500 hover:text-slate-300'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: skill.accent }}
                  aria-hidden="true"
                />
                <span>{skill.name}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-3.5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {selectedSkill ? (
            <>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${SECTION_META[selectedSkill.sectionId].badgeClass}`}
                  >
                    <Brain size={11} aria-hidden="true" />
                    {selectedSkill.lobeName}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    NODE {String(currentIndex).padStart(2, '0')} / {ALL_BRAIN_SKILLS.length}
                  </span>
                  <span className="font-mono text-xs text-[#d8b56f]">
                    {selectedSkill.language}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-xl font-semibold text-white">
                  {selectedSkill.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Drag to orbit around the 3D cortex, toggle X-Ray Axons, or click any neuron to inspect its neural pathway.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <pre className="max-w-md overflow-x-auto rounded-xl border border-white/10 bg-[#05080d] px-3.5 py-2 font-mono text-[11px] leading-5 text-slate-200">
                  <code>{selectedSkill.example.split('\n').slice(0, 3).join('\n')}</code>
                </pre>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepSkill(-1)}
                    aria-label="Previous skill neuron"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#141a26] text-slate-200 transition hover:border-[#d8b56f] hover:text-white"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSkill(1)}
                    aria-label="Next skill neuron"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#141a26] text-slate-200 transition hover:border-[#d8b56f] hover:text-white"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSkillCode?.(selectedSkill)}
                    className="btn btn-primary h-10 px-4 py-2 text-xs"
                  >
                    <Code2 size={14} aria-hidden="true" />
                    <span>Inspect Code</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-lg font-semibold text-white">
                  Full-Stack 3D Neural Brain Overview
                </p>
                <p className="text-xs text-slate-400">
                  Select any cortical lobe tab above or click one of the 15 skill neurons on the brain to focus live in 3D.
                </p>
              </div>
              <button
                type="button"
                onClick={() => stepSkill(1)}
                className="btn btn-primary h-10 px-4 py-2 text-xs"
              >
                <Brain size={14} aria-hidden="true" />
                <span>Start Neural Tour</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Interactive2DBrainFallback({
  activeSection,
  selectedSkill,
  onSelectSection,
  onSelectSkill,
}) {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[radial-gradient(circle_at_50%_35%,#141c2e,#060911)] p-5 sm:p-7">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[#d8b56f]">
          3D Neural Skill Brain (2D Cortical View)
        </span>
        <span className="font-mono text-xs text-slate-400">15 Synapses Active</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(['frontend', 'backend', 'tools']).map((secId) => {
          const meta = SECTION_META[secId]
          const items = ALL_BRAIN_SKILLS.filter((s) => s.sectionId === secId)
          const focused = activeSection === secId
          return (
            <div
              key={secId}
              className={`rounded-2xl border p-3.5 transition ${
                focused
                  ? 'border-[#d8b56f]/70 bg-white/[0.06]'
                  : 'border-white/10 bg-white/[0.02]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectSection(secId)}
                className="flex w-full items-center justify-between text-left font-display text-base font-semibold text-white"
              >
                <span>{meta.label}</span>
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: meta.accent }}
                />
              </button>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {items.map((skill) => (
                  <button
                    key={skill.name}
                    type="button"
                    onClick={() => onSelectSkill(skill)}
                    className={`rounded-lg border px-2 py-1 text-xs transition ${
                      selectedSkill?.name === skill.name
                        ? 'border-[#d8b56f] bg-[#d8b56f]/20 text-white'
                        : 'border-white/10 bg-[#0d121c] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {skill.name}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
