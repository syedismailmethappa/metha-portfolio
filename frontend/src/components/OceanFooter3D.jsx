import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Anchor, Compass, LocateFixed, Waves } from 'lucide-react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { SECTION_LINKS } from '../data/site'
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

// 4-wave directional spectrum shared identically between GLSL vertex shader and JS buoyancy physics
const OCEAN_WAVES = [
  { dx: 0.86, dz: 0.51, amp: 0.145, freq: 0.52, speed: 1.35 },
  { dx: -0.62, dz: 0.78, amp: 0.095, freq: 0.84, speed: 1.85 },
  { dx: 0.32, dz: -0.94, amp: 0.068, freq: 1.32, speed: 2.25 },
  { dx: -0.92, dz: -0.38, amp: 0.042, freq: 2.15, speed: 2.95 },
]

function sampleOceanBuoyancy(x, z, time, swellScale, out) {
  let y = 0
  let dhdx = 0
  let dhdz = 0
  for (let i = 0; i < OCEAN_WAVES.length; i += 1) {
    const w = OCEAN_WAVES[i]
    const amp = w.amp * swellScale
    const phase = (x * w.dx + z * w.dz) * w.freq + time * w.speed
    const s = Math.sin(phase)
    const c = Math.cos(phase)
    y += s * amp
    const slope = c * amp * w.freq
    dhdx += slope * w.dx
    dhdz += slope * w.dz
  }
  out.y = y
  out.dhdx = dhdx
  out.dhdz = dhdz
}

const ORDERED_BUOYS = SECTION_LINKS.map((sec, idx) => {
  const cols = SECTION_LINKS.length
  const spacing = 2.08
  const x = (idx - (cols - 1) / 2) * spacing
  const z = idx % 2 === 0 ? 0.42 : -0.38
  const palette = ['#e5c47c', '#60a5fa', '#34d399', '#f59e0b', '#a78bfa', '#38bdf8']
  return {
    ...sec,
    order: String(idx + 1).padStart(2, '0'),
    x,
    z,
    accent: palette[idx % palette.length],
    phaseOffset: idx * 0.85,
  }
})

function createBuoySignTexture(order, label, accent, hovered) {
  const canvas = document.createElement('canvas')
  canvas.width = 420
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = hovered ? 'rgba(18, 25, 38, 0.96)' : 'rgba(9, 13, 22, 0.9)'
  ctx.strokeStyle = hovered ? accent : 'rgba(255, 255, 255, 0.25)'
  ctx.lineWidth = hovered ? 4 : 2.5
  ctx.beginPath()
  ctx.roundRect(10, 10, canvas.width - 20, canvas.height - 20, 22)
  ctx.fill()
  ctx.stroke()

  // Order badge block
  ctx.fillStyle = accent
  ctx.beginPath()
  ctx.roundRect(24, 28, 72, 72, 14)
  ctx.fill()

  ctx.fillStyle = '#090d14'
  ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(order, 60, 65)

  // Section title
  ctx.fillStyle = '#f8f5ec'
  ctx.font = '700 34px Manrope, system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(label.toUpperCase(), 116, 65)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function OceanEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 1.15
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function RealisticWaterSurface({ swellScale, reducedMotion }) {
  const matRef = useRef(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSwell: { value: swellScale },
    }),
    [],
  )

  // Pre-rotate ocean plane to lie flat on XZ world plane so vertex heights displace directly in +Y
  const waterGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(36, 22, 144, 96)
    geom.rotateX(-Math.PI / 2)
    return geom
  }, [])

  useEffect(() => () => waterGeom.dispose(), [waterGeom])

  useEffect(() => {
    uniforms.uSwell.value = swellScale
  }, [swellScale, uniforms])

  useFrame((state, delta) => {
    if (!reducedMotion) {
      uniforms.uTime.value = state.clock.elapsedTime
    }
    uniforms.uSwell.value = THREE.MathUtils.damp(uniforms.uSwell.value, swellScale, 4.5, delta)
  })

  const onBeforeCompile = useCallback(
    (shader) => {
      shader.uniforms.uTime = uniforms.uTime
      shader.uniforms.uSwell = uniforms.uSwell

      shader.vertexShader = `
        uniform float uTime;
        uniform float uSwell;
        varying float vWaveHeight;
        varying vec3 vWaterWorldPos;
      ` + shader.vertexShader

      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `
        #include <beginnormal_vertex>
        vec2 wp = position.xz;
        float h = 0.0;
        float dhdx = 0.0;
        float dhdz = 0.0;

        float p1 = (wp.x * 0.86 + wp.y * 0.51) * 0.52 + uTime * 1.35;
        float a1 = 0.145 * uSwell;
        h += sin(p1) * a1;
        dhdx += cos(p1) * a1 * 0.52 * 0.86;
        dhdz += cos(p1) * a1 * 0.52 * 0.51;

        float p2 = (wp.x * -0.62 + wp.y * 0.78) * 0.84 + uTime * 1.85;
        float a2 = 0.095 * uSwell;
        h += sin(p2) * a2;
        dhdx += cos(p2) * a2 * 0.84 * -0.62;
        dhdz += cos(p2) * a2 * 0.84 * 0.78;

        float p3 = (wp.x * 0.32 + wp.y * -0.94) * 1.32 + uTime * 2.25;
        float a3 = 0.068 * uSwell;
        h += sin(p3) * a3;
        dhdx += cos(p3) * a3 * 1.32 * 0.32;
        dhdz += cos(p3) * a3 * 1.32 * -0.94;

        float p4 = (wp.x * -0.92 + wp.y * -0.38) * 2.15 + uTime * 2.95;
        float a4 = 0.042 * uSwell;
        h += sin(p4) * a4;
        dhdx += cos(p4) * a4 * 2.15 * -0.92;
        dhdz += cos(p4) * a4 * 2.15 * -0.38;

        objectNormal = normalize(vec3(-dhdx, 1.0, -dhdz));
        `,
      )

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.y += h;
        vWaveHeight = h;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `,
      )

      shader.fragmentShader = `
        uniform float uTime;
        varying float vWaveHeight;
        varying vec3 vWaterWorldPos;
      ` + shader.fragmentShader

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float crest = smoothstep(-0.16, 0.22, vWaveHeight);
        vec3 abyssColor = vec3(0.015, 0.055, 0.11);
        vec3 midOcean = vec3(0.04, 0.17, 0.27);
        vec3 scatterCrest = vec3(0.09, 0.34, 0.45);
        vec3 waterCol = mix(abyssColor, midOcean, smoothstep(0.0, 0.6, crest));
        waterCol = mix(waterCol, scatterCrest, smoothstep(0.55, 1.0, crest));

        // Micro-caustic shimmer & subtle crest whitecap foam
        float micro = sin(vWaterWorldPos.x * 5.2 + uTime * 2.4) * cos(vWaterWorldPos.z * 4.8 - uTime * 1.9);
        float foam = smoothstep(0.145, 0.255, vWaveHeight + micro * 0.028);
        waterCol = mix(waterCol, vec3(0.84, 0.91, 0.96), foam * 0.42);
        diffuseColor.rgb = waterCol;
        `,
      )
    },
    [uniforms],
  )

  return (
    <mesh geometry={waterGeom} receiveShadow>
      <meshPhysicalMaterial
        ref={matRef}
        color="#0b2c40"
        roughness={0.075}
        metalness={0.12}
        clearcoat={1}
        clearcoatRoughness={0.06}
        ior={1.333}
        reflectivity={0.95}
        envMapIntensity={1.6}
        onBeforeCompile={onBeforeCompile}
        customProgramCacheKey={() => 'realistic-ocean-water-v1'}
      />
    </mesh>
  )
}

function FloatingSectionPontoon({ buoy, swellScale, reducedMotion, onHoverChange, onNavigate }) {
  const hullRef = useRef(null)
  const wakeRef = useRef(null)
  const crystalRef = useRef(null)
  const [hovered, setHovered] = useState(false)
  const sampleOut = useMemo(() => ({ y: 0, dhdx: 0, dhdz: 0 }), [])

  const signTex = useMemo(
    () => createBuoySignTexture(buoy.order, buoy.label, buoy.accent, hovered),
    [buoy.order, buoy.label, buoy.accent, hovered],
  )

  useEffect(() => () => signTex.dispose(), [signTex])

  useFrame((state, delta) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime
    sampleOceanBuoyancy(buoy.x, buoy.z, t, swellScale, sampleOut)

    if (hullRef.current) {
      const targetY = sampleOut.y - 0.015 + (hovered ? 0.14 : 0)
      hullRef.current.position.y = THREE.MathUtils.damp(hullRef.current.position.y, targetY, 10, delta)
      // Physical pitch and roll matched to ocean slope
      const targetRx = -sampleOut.dhdz * 0.72
      const targetRz = sampleOut.dhdx * 0.72
      hullRef.current.rotation.x = THREE.MathUtils.damp(hullRef.current.rotation.x, targetRx, 8, delta)
      hullRef.current.rotation.z = THREE.MathUtils.damp(hullRef.current.rotation.z, targetRz, 8, delta)
      if (!reducedMotion) {
        hullRef.current.rotation.y = Math.sin(t * 0.55 + buoy.phaseOffset) * 0.06
      }
    }

    if (crystalRef.current && !reducedMotion) {
      crystalRef.current.rotation.y += delta * (hovered ? 2.4 : 0.85)
    }

    if (wakeRef.current) {
      const pulse = reducedMotion ? 0.35 : ((t * 0.42 + buoy.phaseOffset) % 1)
      const s = 1.0 + pulse * 0.85
      wakeRef.current.scale.set(s, s, 1)
      wakeRef.current.position.y = sampleOut.y + 0.015
      wakeRef.current.material.opacity = (1 - pulse) * (hovered ? 0.58 : 0.28)
    }
  })

  return (
    <group
      position={[buoy.x, 0, buoy.z]}
      onClick={(e) => {
        e.stopPropagation()
        onNavigate(buoy)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        onHoverChange(buoy)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        onHoverChange(null)
        document.body.style.cursor = ''
      }}
    >
      {/* Expanding water wake ring */}
      <mesh ref={wakeRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.56, 0.63, 36]} />
        <meshBasicMaterial color={buoy.accent} transparent opacity={0.28} side={THREE.DoubleSide} />
      </mesh>

      {/* Multi-part floating marine pontoon craft */}
      <group ref={hullRef}>
        {/* Submerged dark marine ballast keel */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.56, 0.42, 0.14, 8]} />
          <meshStandardMaterial color="#0b111b" roughness={0.5} metalness={0.6} />
        </mesh>

        {/* Orange-gold marine fender collar */}
        <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.56, 0.048, 12, 32]} />
          <meshStandardMaterial
            color="#1c2432"
            roughness={0.35}
            metalness={0.7}
            emissive={buoy.accent}
            emissiveIntensity={hovered ? 0.45 : 0.12}
          />
        </mesh>

        {/* Sculpted brushed steel deck */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.56, 0.09, 8]} />
          <meshStandardMaterial color="#181f2c" metalness={0.82} roughness={0.25} />
        </mesh>

        {/* Brass mooring ring & pedestal */}
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.16, 0.22, 0.12, 16]} />
          <meshStandardMaterial color="#c6a86b" metalness={0.9} roughness={0.22} />
        </mesh>

        {/* Beacon Mast */}
        <mesh position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.035, 0.05, 0.38, 12]} />
          <meshStandardMaterial color="#273142" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Glowing Navigation Crystal */}
        <mesh ref={crystalRef} position={[0, 0.62, 0]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshPhysicalMaterial
            color={buoy.accent}
            emissive={buoy.accent}
            emissiveIntensity={hovered ? 2.1 : 1.0}
            roughness={0.12}
            metalness={0.3}
            clearcoat={1}
          />
        </mesh>

        {/* Crisp Ordered Floating Section Plaque (01 .. 06) */}
        <sprite position={[0, hovered ? 1.18 : 1.05, 0]} scale={[1.42, 0.43, 1]}>
          <spriteMaterial map={signTex} transparent depthWrite={false} />
        </sprite>
      </group>
    </group>
  )
}

function HarborScene({ swellMode, reducedMotion, resetStamp, onHoverChange, onNavigate }) {
  const controlsRef = useRef(null)
  const { camera } = useThree()
  const swellScale = swellMode === 'swell' ? 1.0 : 0.42

  useEffect(() => {
    if (!resetStamp || !controlsRef.current) return
    camera.position.set(0, 3.1, 7.3)
    controlsRef.current.target.set(0, 0.25, 0.1)
    controlsRef.current.update()
  }, [resetStamp, camera])

  return (
    <>
      <color attach="background" args={['#050a12']} />
      <fog attach="fog" args={['#050a12', 8.5, 21]} />

      <OceanEnvironment />

      <ambientLight intensity={0.42} />
      {/* Warm golden-hour rim sun reflecting across water ripples */}
      <directionalLight position={[6, 5.5, -8]} intensity={2.2} color="#ffdfb0" />
      <directionalLight position={[-6, 7, 6]} intensity={0.85} color="#7ec8ff" />
      <pointLight position={[0, 2.5, 2]} intensity={1.3} distance={14} color="#d8b56f" />

      {/* Distant backlit horizon moon/sun glow */}
      <mesh position={[0, 2.1, -13]}>
        <sphereGeometry args={[1.15, 24, 24]} />
        <meshBasicMaterial color="#ffe4b5" transparent opacity={0.85} />
      </mesh>

      <RealisticWaterSurface swellScale={swellScale} reducedMotion={reducedMotion} />

      {ORDERED_BUOYS.map((buoy) => (
        <FloatingSectionPontoon
          key={buoy.id}
          buoy={buoy}
          swellScale={swellScale}
          reducedMotion={reducedMotion}
          onHoverChange={onHoverChange}
          onNavigate={onNavigate}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={0.48}
        maxPolarAngle={Math.PI * 0.44}
        minAzimuthAngle={-0.65}
        maxAzimuthAngle={0.65}
        target={[0, 0.25, 0.1]}
      />
    </>
  )
}

export default function OceanFooter3D({ onNavigateSection }) {
  const webglSupported = useWebGL()
  const reducedMotion = usePrefersReducedMotion()
  const containerRef = useRef(null)
  const [inView, setInView] = useState(false)
  const [nearViewport, setNearViewport] = useState(false)
  const [isSoftwareGl] = useState(detectSoftwareWebGL)
  const [contextLost, setContextLost] = useState(false)
  const [swellMode, setSwellMode] = useState('swell')
  const [hoveredBuoy, setHoveredBuoy] = useState(null)
  const [resetStamp, setResetStamp] = useState(0)

  // Lazy-mount WebGL context only when scrolled near bottom to conserve GPU contexts across the page
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      setNearViewport(true)
      return
    }
    const nearObs = new IntersectionObserver(
      ([entry]) => setNearViewport(entry.isIntersecting),
      { rootMargin: '900px 0px' },
    )
    const activeObs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '220px 0px' },
    )
    nearObs.observe(el)
    activeObs.observe(el)
    return () => {
      nearObs.disconnect()
      activeObs.disconnect()
    }
  }, [])

  const handleNavigate = useCallback(
    (buoy) => {
      playKeyClick({ isEnter: true, variant: 'primary' })
      if (onNavigateSection) {
        onNavigateSection(buoy.id)
      } else {
        document.getElementById(buoy.id)?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
        })
      }
    },
    [onNavigateSection, reducedMotion],
  )

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-[1.75rem] border border-[#c6a86b]/25 bg-[#050a12] shadow-[0_28px_72px_-24px_rgba(0,0,0,0.85)]"
    >
      {/* Top Ocean Harbor Telemetry Bar (solid surface over canvas edge, no backdrop-blur) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080f1a] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-200 sm:text-sm">
          <Anchor size={15} className="text-[#d8b56f]" aria-hidden="true" />
          <span className="font-display text-base font-semibold text-white">
            Interactive Navigation Harbor
          </span>
          <span className="hidden text-slate-500 sm:inline">·</span>
          <span className="hidden font-mono text-xs text-[#d8b56f] sm:inline">
            {hoveredBuoy
              ? `BUOY ${hoveredBuoy.order} · FLY TO ${hoveredBuoy.label.toUpperCase()}`
              : '01 HOME — 06 CONTACT BUOYANT DOCK'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-white/15 bg-[#050911] p-0.5"
            role="group"
            aria-label="Water motion mode"
          >
            <button
              type="button"
              onClick={() => {
                playKeyClick({ isEnter: false, variant: 'soft' })
                setSwellMode('swell')
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                swellMode === 'swell'
                  ? 'bg-[#d8b56f] text-[#120f08]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Waves size={13} aria-hidden="true" />
              <span>Swell</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playKeyClick({ isEnter: false, variant: 'soft' })
                setSwellMode('calm')
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                swellMode === 'calm'
                  ? 'bg-[#d8b56f] text-[#120f08]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Compass size={13} aria-hidden="true" />
              <span>Calm</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playKeyClick({ isEnter: false, variant: 'soft' })
              setResetStamp(Date.now())
            }}
            aria-label="Reset ocean camera view"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-[#0a1220] text-slate-200 transition hover:border-[#d8b56f] hover:text-white"
          >
            <LocateFixed size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 3D Realistic Water Viewport */}
      <div className="relative h-[260px] w-full sm:h-[310px]">
        {webglSupported && !contextLost && nearViewport ? (
          <SceneBoundary fallback={<WaterHarborFallback onNavigate={handleNavigate} />}>
            <Canvas
              frameloop={inView ? 'always' : 'demand'}
              dpr={isSoftwareGl ? 1 : [1, 1.75]}
              camera={{ position: [0, 3.1, 7.3], fov: 40, near: 0.1, far: 50 }}
              gl={{
                antialias: !isSoftwareGl,
                powerPreference: 'high-performance',
              }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping
                gl.toneMappingExposure = 1.1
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
              <HarborScene
                swellMode={swellMode}
                reducedMotion={reducedMotion}
                resetStamp={resetStamp}
                onHoverChange={setHoveredBuoy}
                onNavigate={handleNavigate}
              />
            </Canvas>
          </SceneBoundary>
        ) : (
          <WaterHarborFallback onNavigate={handleNavigate} />
        )}

        {/* Crisp solid-background bottom instruction pill (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute bottom-3 left-3 sm:left-5">
          <div className="rounded-lg border border-white/15 bg-[#050a12]/90 px-3 py-1 text-[11px] font-medium text-slate-300">
            Drag to look across the water · Click any floating buoy (01–06) to jump to that section
          </div>
        </div>
      </div>
    </div>
  )
}

function WaterHarborFallback({ onNavigate }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(180deg,#060d18_0%,#0a2338_60%,#05121f_100%)] p-5 sm:p-7">
      <div className="flex items-center justify-between text-xs font-mono text-[#d8b56f]">
        <span>FLOATING NAVIGATION DOCK</span>
        <span>01 HOME — 06 CONTACT</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {ORDERED_BUOYS.map((buoy) => (
          <button
            key={buoy.id}
            type="button"
            onClick={() => onNavigate(buoy)}
            className="flex flex-col items-start rounded-xl border border-white/15 bg-[#091524]/90 p-3 text-left transition hover:-translate-y-1 hover:border-[#d8b56f]"
          >
            <span className="font-mono text-xs font-bold" style={{ color: buoy.accent }}>
              {buoy.order}
            </span>
            <span className="mt-1 font-display text-sm font-semibold text-white">
              {buoy.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
