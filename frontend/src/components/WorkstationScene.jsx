import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { gsap } from 'gsap'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { SceneBoundary } from './OrbFallback'
import MechanicalKeyboard from './workstation/MechanicalKeyboard'
import {
  DesktopMonitor,
  GamingMouse,
  PCTower,
  StudioDeskEnvironment,
  StudioOverheadPCLED,
} from './workstation/WorkstationProps'
import {
  charToKeyCode,
  KB_POS,
  needsShift,
  PYTHON_FULL_TEXT,
} from './workstation/layout'
import { createCodeScreenController } from './workstation/textures'

// Detect software WebGL (headless/VDI/no-GPU) purely to scale rendering cost.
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

const _target = new THREE.Vector3()
const _restPos = new THREE.Vector3()
const _restTarget = new THREE.Vector3()

// Aspect-aware hero framing centered over the 3D mechanical keyboard so all
// 68 sculpted keys — including the glowing gold ENTER key — fit cleanly on
// ultrawide monitors, laptops, tablets, and portrait phones without clipping.
function getGateFrame(aspect = 1.6) {
  const safeAspect = Math.max(0.45, Math.min(2.4, aspect))
  const isNarrow = safeAspect < 1.0
  const fov = isNarrow ? 50 : 40
  const vFovRad = (fov * Math.PI) / 180
  const keyboardWidth = isNarrow ? 1.88 : 1.98
  const minDistForWidth = keyboardWidth / (2 * Math.tan(vFovRad / 2) * safeAspect)
  const dist = Math.max(isNarrow ? 1.9 : 1.66, minDistForWidth)

  return {
    cx: KB_POS[0] + (isNarrow ? 0.0 : 0.06),
    cy: 0.06 + dist * (isNarrow ? 0.72 : 0.66),
    cz: KB_POS[2] + dist * (isNarrow ? 0.68 : 0.75),
    tx: KB_POS[0] + (isNarrow ? 0.0 : 0.02),
    ty: 0.05,
    tz: KB_POS[2] - 0.02,
    fov,
  }
}

function getPortfolioFrame(isMobile) {
  if (isMobile) {
    return {
      cx: 0.08,
      cy: 1.56,
      cz: 4.35,
      tx: 0.08,
      ty: 0.32,
      tz: -0.12,
      fov: 42,
    }
  }
  return {
    cx: -0.12,
    cy: 1.24,
    cz: 3.35,
    tx: -0.68,
    ty: 0.54,
    tz: -0.18,
    fov: 40,
  }
}

function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.78
    pmrem.dispose()

    return () => {
      scene.environment = null
      env.texture.dispose()
    }
  }, [gl, scene])

  return null
}

function CinematicPostFX({ rigRef, isMobile }) {
  const { gl, scene, camera, size } = useThree()
  const composerRef = useRef(null)
  const bokehRef = useRef(null)

  useEffect(() => {
    const composer = new EffectComposer(gl)
    composer.setSize(size.width, size.height)
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5))

    const renderPass = new RenderPass(scene, camera)
    const bokehPass = !isMobile
      ? new BokehPass(scene, camera, {
          focus: 1.2,
          aperture: 0.0,
          maxblur: 0.0055,
        })
      : null
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      isMobile ? 0.22 : 0.28,
      0.5,
      0.86,
    )
    const outputPass = new OutputPass()

    composer.addPass(renderPass)
    if (bokehPass) {
      bokehPass.enabled = false
      composer.addPass(bokehPass)
    }
    composer.addPass(bloomPass)
    composer.addPass(outputPass)

    composerRef.current = composer
    bokehRef.current = bokehPass

    return () => {
      composer.dispose()
      composerRef.current = null
      bokehRef.current = null
    }
  }, [camera, gl, isMobile, scene, size.height, size.width])

  useFrame(() => {
    if (!composerRef.current) return
    if (bokehRef.current) {
      const active = rigRef.current.dofAperture > 0.0001
      bokehRef.current.enabled = active
      if (active) {
        bokehRef.current.uniforms.focus.value = rigRef.current.dofFocus
        bokehRef.current.uniforms.aperture.value = rigRef.current.dofAperture
      }
    }
    composerRef.current.render()
  }, 1)

  return null
}

function WorkstationRig({
  entered,
  enterSignal,
  returnSignal,
  isSoftwareGl,
  onReady,
  onEnterKey,
  onTransitionComplete,
  onKeyTyped,
}) {
  const { camera, gl, size } = useThree()
  const isMobile = size.width < 768
  const maxAnisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 4), [gl])

  const screenController = useMemo(() => createCodeScreenController(maxAnisotropy), [maxAnisotropy])
  useEffect(() => () => screenController.dispose(), [screenController])

  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const onTransitionCompleteRef = useRef(onTransitionComplete)
  onTransitionCompleteRef.current = onTransitionComplete

  useEffect(() => {
    onReadyRef.current?.()
  }, [])

  const screenLightRef = useRef(null)
  const timelineRef = useRef(null)
  const transitioningRef = useRef(false)
  const modeRef = useRef(entered ? 'portfolio' : 'gate')
  const pointerRef = useRef({ x: 0, y: 0 })

  const powerRef = useRef(entered ? 1 : 0)
  const typingStateRef = useRef({
    charCount: entered ? Math.floor(PYTHON_FULL_TEXT.length * 0.55) : 0,
    accumulator: 0,
    pendingKeys: [],
  })

  const initialFrame = useMemo(
    () => (entered ? getPortfolioFrame(isMobile) : getGateFrame(size.width / Math.max(1, size.height))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const rigRef = useRef({
    cx: initialFrame.cx,
    cy: initialFrame.cy,
    cz: initialFrame.cz,
    tx: initialFrame.tx,
    ty: initialFrame.ty,
    tz: initialFrame.tz,
    fov: initialFrame.fov,
    dofFocus: 1.25,
    dofAperture: 0.0,
    monitorPower: entered ? 1 : 0,
  })

  useEffect(() => {
    if (isMobile) return undefined
    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = (e.clientY / window.innerHeight) * 2 - 1
      pointerRef.current.x = Math.max(-1, Math.min(1, nx))
      pointerRef.current.y = Math.max(-1, Math.min(1, ny))
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [isMobile])

  // Animate dramatic camera dive from keyboard -> monitor power-on -> full workstation hero.
  const playEnterDive = () => {
    timelineRef.current?.kill()
    transitioningRef.current = true
    modeRef.current = 'entering'
    const rig = rigRef.current
    const rest = getPortfolioFrame(window.innerWidth < 768)

    // Visually slam the physical 3D ENTER key down right as the camera launches.
    typingStateRef.current.pendingKeys.push('Enter')
    powerRef.current = 0
    typingStateRef.current.charCount = 0

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onUpdate: () => {
        powerRef.current = rig.monitorPower
      },
      onComplete: () => {
        transitioningRef.current = false
        modeRef.current = 'portfolio'
        powerRef.current = 1
        onTransitionCompleteRef.current?.()
      },
    })

    // Brief tactile beat focusing slightly closer onto the struck Enter key.
    tl.to(
      rig,
      {
        cx: KB_POS[0] + 0.36,
        cy: 0.42,
        cz: 0.94,
        tx: KB_POS[0] + 0.38,
        ty: 0.08,
        tz: KB_POS[2],
        fov: 36,
        dofFocus: 0.68,
        dofAperture: 0.0018,
        duration: 0.48,
        ease: 'power2.out',
      },
      0,
    )

    // Pull back and lift up revealing desk, coiled cable & monitor waking up.
    tl.to(
      rig,
      {
        cx: -0.22,
        cy: 0.88,
        cz: 1.72,
        tx: -0.14,
        ty: 0.68,
        tz: -0.4,
        fov: 39,
        dofFocus: 1.9,
        dofAperture: 0.0005,
        duration: 1.15,
        ease: 'power2.inOut',
      },
      0.42,
    )
    tl.to(
      rig,
      {
        monitorPower: 1,
        duration: 1.05,
        ease: 'power2.out',
      },
      0.58,
    )

    // Sweep out into the full studio workstation hero composition.
    tl.to(
      rig,
      {
        cx: rest.cx,
        cy: rest.cy,
        cz: rest.cz,
        tx: rest.tx,
        ty: rest.ty,
        tz: rest.tz,
        fov: rest.fov,
        dofFocus: 3.3,
        dofAperture: 0.0,
        duration: 1.35,
        ease: 'power3.out',
      },
      1.48,
    )

    timelineRef.current = tl
  }

  // Smoothly fly back down onto the interactive 3D keyboard gate.
  const playReturnToGate = () => {
    timelineRef.current?.kill()
    transitioningRef.current = true
    modeRef.current = 'returning'
    const rig = rigRef.current
    const gate = getGateFrame(window.innerWidth / Math.max(1, window.innerHeight))

    const tl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onUpdate: () => {
        powerRef.current = rig.monitorPower
      },
      onComplete: () => {
        transitioningRef.current = false
        modeRef.current = 'gate'
      },
    })

    tl.to(
      rig,
      {
        cx: gate.cx,
        cy: gate.cy,
        cz: gate.cz,
        tx: gate.tx,
        ty: gate.ty,
        tz: gate.tz,
        fov: gate.fov,
        dofFocus: 1.25,
        dofAperture: 0.0,
        monitorPower: 0.12,
        duration: 1.25,
      },
      0,
    )

    timelineRef.current = tl
  }

  useEffect(() => {
    if (enterSignal === 0) return
    playEnterDive()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enterSignal])

  useEffect(() => {
    if (returnSignal === 0) return
    playReturnToGate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnSignal])

  useEffect(() => () => timelineRef.current?.kill(), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const elapsed = state.clock.elapsedTime
    const rig = rigRef.current
    const typing = typingStateRef.current

    // In portfolio mode, automatically type Python code on the monitor + matching keys.
    if (modeRef.current === 'portfolio' || modeRef.current === 'entering') {
      const charsPerSec = modeRef.current === 'entering' ? 42 : 16
      if (powerRef.current > 0.35) {
        typing.accumulator += dt * charsPerSec
        while (typing.accumulator >= 1) {
          typing.accumulator -= 1
          if (typing.charCount < PYTHON_FULL_TEXT.length) {
            const ch = PYTHON_FULL_TEXT[typing.charCount]
            typing.charCount += 1
            typing.pendingKeys.push(charToKeyCode(ch))
            if (needsShift(ch)) typing.pendingKeys.push('Shift')
          } else if (modeRef.current === 'portfolio' && Math.sin(elapsed * 0.25) > 0.992) {
            typing.charCount = 0
          }
        }
      }
    }

    screenController.render(typing.charCount, powerRef.current, elapsed)

    // Smooth camera update.
    if (transitioningRef.current) {
      camera.position.set(rig.cx, rig.cy, rig.cz)
      _target.set(rig.tx, rig.ty, rig.tz)
      camera.lookAt(_target)
      if (Math.abs(camera.fov - rig.fov) > 0.05) {
        camera.fov = rig.fov
        camera.updateProjectionMatrix()
      }
    } else if (modeRef.current === 'gate') {
      const gate = getGateFrame(size.width / Math.max(1, size.height))
      const px = pointerRef.current.x
      const py = pointerRef.current.y
      // Subtle responsive tilt over the keyboard so every angle glints light across the keycaps.
      _restPos.set(
        gate.cx + px * 0.16,
        gate.cy - py * 0.08 + Math.sin(elapsed * 0.5) * 0.012,
        gate.cz - py * 0.05,
      )
      _restTarget.set(gate.tx + px * 0.05, gate.ty, gate.tz - py * 0.03)

      rig.cx = THREE.MathUtils.damp(rig.cx, _restPos.x, 4.2, dt)
      rig.cy = THREE.MathUtils.damp(rig.cy, _restPos.y, 4.2, dt)
      rig.cz = THREE.MathUtils.damp(rig.cz, _restPos.z, 4.2, dt)
      rig.tx = THREE.MathUtils.damp(rig.tx, _restTarget.x, 4.5, dt)
      rig.ty = THREE.MathUtils.damp(rig.ty, _restTarget.y, 4.5, dt)
      rig.tz = THREE.MathUtils.damp(rig.tz, _restTarget.z, 4.5, dt)

      camera.position.set(rig.cx, rig.cy, rig.cz)
      _target.set(rig.tx, rig.ty, rig.tz)
      camera.lookAt(_target)
      if (Math.abs(camera.fov - gate.fov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, gate.fov, 4, dt)
        camera.updateProjectionMatrix()
      }
    } else {
      const rest = getPortfolioFrame(isMobile)
      const px = pointerRef.current.x
      const py = pointerRef.current.y
      const parallaxX = isMobile ? 0.08 : 0.28
      const parallaxY = isMobile ? 0.06 : 0.14

      _restPos.set(
        rest.cx + px * parallaxX,
        rest.cy - py * parallaxY + Math.sin(elapsed * 0.35) * 0.015,
        rest.cz,
      )
      _restTarget.set(rest.tx + px * 0.08, rest.ty - py * 0.04, rest.tz)

      rig.cx = THREE.MathUtils.damp(rig.cx, _restPos.x, 3.2, dt)
      rig.cy = THREE.MathUtils.damp(rig.cy, _restPos.y, 3.2, dt)
      rig.cz = THREE.MathUtils.damp(rig.cz, _restPos.z, 3.2, dt)
      rig.tx = THREE.MathUtils.damp(rig.tx, _restTarget.x, 3.5, dt)
      rig.ty = THREE.MathUtils.damp(rig.ty, _restTarget.y, 3.5, dt)
      rig.tz = THREE.MathUtils.damp(rig.tz, _restTarget.z, 3.5, dt)

      camera.position.set(rig.cx, rig.cy, rig.cz)
      _target.set(rig.tx, rig.ty, rig.tz)
      camera.lookAt(_target)
      if (Math.abs(camera.fov - rest.fov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, rest.fov, 4, dt)
        camera.updateProjectionMatrix()
      }
    }

    if (screenLightRef.current) {
      screenLightRef.current.intensity = powerRef.current * 2.2
    }
  })

  return (
    <>
      <color attach="background" args={['#08090d']} />
      <fog attach="fog" args={['#08090d', 4.6, 12.5]} />

      <StudioEnvironment />

      <hemisphereLight args={['#a9c6e8', '#2a1f16', 0.56]} />

      {/* Warm studio key light highlighting beveled keycap edges */}
      <directionalLight
        position={[2.2, 3.9, 2.4]}
        intensity={2.15}
        color="#fff1da"
        castShadow={!isSoftwareGl}
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-1.8}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Cool rim backlight */}
      <directionalLight position={[-2.6, 2.5, -1.8]} intensity={0.95} color="#7db8f0" />

      {/* Warm overhead desk lightbar pool focused right onto keyboard */}
      <pointLight position={[-0.18, 1.16, 0.14]} intensity={1.9} distance={3.0} decay={2} color="#ffe2b3" />

      {/* Dynamic cool screen bounce */}
      <pointLight
        ref={screenLightRef}
        position={[-0.16, 0.78, 0.05]}
        intensity={0}
        distance={3.2}
        decay={2}
        color="#8ccbff"
      />

      <Sparkles
        count={30}
        scale={[3.8, 1.6, 1.8]}
        position={[0.1, 0.85, 0.0]}
        size={1.25}
        speed={0.18}
        opacity={0.3}
        color="#e8d2a0"
      />

      <StudioDeskEnvironment maxAnisotropy={maxAnisotropy} />

      <MechanicalKeyboard
        typingStateRef={typingStateRef}
        maxAnisotropy={maxAnisotropy}
        gateActive={!entered && !transitioningRef.current}
        onEnterPressed={onEnterKey}
        onAnyKeyPressed={onKeyTyped}
      />

      <GamingMouse />

      <DesktopMonitor
        screenTexture={screenController.texture}
        powerRef={powerRef}
        maxAnisotropy={maxAnisotropy}
      />

      <PCTower isSoftwareGl={isSoftwareGl} />

      <StudioOverheadPCLED />

      {!isSoftwareGl ? (
        <SceneBoundary fallback={null}>
          <CinematicPostFX rigRef={rigRef} isMobile={isMobile} />
        </SceneBoundary>
      ) : null}
    </>
  )
}

export default function WorkstationScene({
  entered = false,
  enterSignal = 0,
  returnSignal = 0,
  onReady,
  onEnterKey,
  onTransitionComplete,
  onKeyTyped,
  onContextLost,
}) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), [])
  const wrapRef = useRef(null)
  const [inView, setInView] = useState(true)
  const isMobileViewport = useMemo(
    () => (typeof window !== 'undefined' ? window.innerWidth < 768 : false),
    [],
  )

  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '80px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={wrapRef}
      className="h-full w-full"
      role="region"
      aria-label="Interactive 3D mechanical keyboard. Click the glowing ENTER key to enter the portfolio."
    >
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : isMobileViewport ? [1, 1.25] : [1, 1.5]}
        camera={{ fov: 40, near: 0.05, far: 30, position: [KB_POS[0] + 0.06, 0.96, 1.24] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        style={{ width: '100%', height: '100%', display: 'block' }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement
          canvas.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault()
              onContextLost?.()
            },
            false,
          )
        }}
      >
        <WorkstationRig
          entered={entered}
          enterSignal={enterSignal}
          returnSignal={returnSignal}
          isSoftwareGl={isSoftwareGl}
          onReady={onReady}
          onEnterKey={onEnterKey}
          onTransitionComplete={onTransitionComplete}
          onKeyTyped={onKeyTyped}
        />
      </Canvas>
    </div>
  )
}
