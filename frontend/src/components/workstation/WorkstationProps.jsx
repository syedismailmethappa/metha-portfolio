import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as THREE from 'three'
import { playKeyClick } from './sound'
import {
  DESK_DEPTH,
  DESK_THICKNESS,
  DESK_TOP_Y,
  DESK_WIDTH,
  MAT_DEPTH,
  MAT_POS,
  MAT_THICKNESS,
  MAT_WIDTH,
  MONITOR_CENTER_Y,
  MONITOR_POS,
  MONITOR_SCREEN_H,
  MONITOR_SCREEN_W,
  MOUSE_POS,
  PC_POS,
  PC_ROT_Y,
  SPEAKER_LEFT_POS,
  SPEAKER_RIGHT_POS,
  WALL_Z,
} from './layout'
import {
  createBrushedMetalTexture,
  createDeskMatTextures,
  createRadialShadowTexture,
  createWallBiasGlowTexture,
  createWalnutDeskTextures,
} from './textures'

const _rgbColor = new THREE.Color()

// Spinning RGB cooling fan composite sub-assembly used inside the CPU cabinet.
function CoolingFan({ position, rotation = [0, 0, 0], radius = 0.095, color = '#5ec8ff', spinSpeed = 5.5 }) {
  const rotorRef = useRef(null)
  const ringRef = useRef(null)

  useFrame((state, delta) => {
    if (rotorRef.current) {
      rotorRef.current.rotation.z -= Math.min(delta, 0.05) * spinSpeed
    }
    if (ringRef.current) {
      const pulse = 0.92 + Math.sin(state.clock.elapsedTime * 1.6 + position[1] * 3) * 0.14
      ringRef.current.emissiveIntensity = 1.25 * pulse
    }
  })

  const blades = [0, 1, 2, 3, 4, 5, 6]

  return (
    <group position={position} rotation={rotation}>
      {/* Outer fan frame housing */}
      <mesh>
        <boxGeometry args={[radius * 2.15, radius * 2.15, 0.028]} />
        <meshStandardMaterial color="#0e0f13" roughness={0.62} metalness={0.22} />
      </mesh>
      {/* Glowing inner diffuser ring */}
      <mesh>
        <torusGeometry args={[radius * 0.88, 0.009, 10, 32]} />
        <meshStandardMaterial
          ref={ringRef}
          color={color}
          emissive={color}
          emissiveIntensity={1.3}
          toneMapped={false}
        />
      </mesh>
      {/* Spinning rotor hub + 7 fan blades */}
      <group ref={rotorRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.25, radius * 0.25, 0.024, 18]} />
          <meshStandardMaterial color="#1f2027" roughness={0.32} metalness={0.78} />
        </mesh>
        {blades.map((b) => {
          const angle = (b / blades.length) * Math.PI * 2
          return (
            <group key={b} rotation={[0, 0, angle]}>
              <mesh position={[radius * 0.52, 0, 0]} rotation={[0.42, 0, 0]}>
                <boxGeometry args={[radius * 0.56, 0.032, 0.005]} />
                <meshStandardMaterial
                  color="#cfd8e3"
                  emissive={color}
                  emissiveIntensity={0.32}
                  roughness={0.38}
                  transparent
                  opacity={0.82}
                />
              </mesh>
            </group>
          )
        })}
      </group>
    </group>
  )
}

export function DesktopMonitor({ screenTexture, powerRef, maxAnisotropy = 4 }) {
  const screenMatRef = useRef(null)
  const biasGlowRef = useRef(null)
  const lightBarRef = useRef(null)

  const resources = useMemo(() => {
    const metalTex = createBrushedMetalTexture(maxAnisotropy)
    const bodyGeo = new RoundedBoxGeometry(MONITOR_SCREEN_W + 0.055, MONITOR_SCREEN_H + 0.068, 0.044, 4, 0.012)
    const baseGeo = new RoundedBoxGeometry(0.56, 0.022, 0.34, 3, 0.008)
    const lightBarGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.72, 16)
    const biasTex = createWallBiasGlowTexture()
    return { metalTex, bodyGeo, baseGeo, lightBarGeo, biasTex }
  }, [maxAnisotropy])

  useEffect(() => {
    return () => {
      resources.metalTex.dispose()
      resources.bodyGeo.dispose()
      resources.baseGeo.dispose()
      resources.lightBarGeo.dispose()
      resources.biasTex.dispose()
    }
  }, [resources])

  useFrame((state) => {
    const p = Math.max(0, Math.min(1, powerRef.current))
    if (screenMatRef.current) {
      // Smoothly ramp screen emissive luminance during monitor power-on.
      screenMatRef.current.emissiveIntensity = p < 0.3 ? p * 3.8 : 0.85 + Math.min(1, (p - 0.3) / 0.5) * 0.42
    }
    if (biasGlowRef.current) {
      const hue = 0.09 + Math.sin(state.clock.elapsedTime * 0.25) * 0.04
      _rgbColor.setHSL(hue, 0.65, 0.62)
      biasGlowRef.current.color.copy(_rgbColor)
      biasGlowRef.current.opacity = 0.25 + p * 0.48
    }
    if (lightBarRef.current) {
      lightBarRef.current.emissiveIntensity = 0.9 + p * 0.9
    }
  })

  return (
    <group position={MONITOR_POS}>
      {/* Weighted brushed aluminum base plate resting flush on desk */}
      <mesh geometry={resources.baseGeo} position={[0, 0.011, -0.02]} castShadow receiveShadow>
        <meshStandardMaterial
          color="#1f2026"
          roughness={0.28}
          metalness={0.86}
          roughnessMap={resources.metalTex}
        />
      </mesh>

      {/* Angled CNC aluminum stand column */}
      <mesh position={[0, 0.38, -0.14]} rotation={[-0.14, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.78, 0.042]} />
        <meshStandardMaterial
          color="#24262e"
          roughness={0.26}
          metalness={0.88}
          roughnessMap={resources.metalTex}
        />
      </mesh>

      {/* Subtle brass collar ring on stand neck */}
      <mesh position={[0, 0.17, -0.11]} rotation={[-0.14, 0, 0]}>
        <boxGeometry args={[0.098, 0.016, 0.048]} />
        <meshStandardMaterial color="#c6a86b" roughness={0.24} metalness={0.95} />
      </mesh>

      {/* Articulated VESA hub behind display */}
      <mesh position={[0, MONITOR_CENTER_Y, -0.085]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.055, 24]} />
        <meshStandardMaterial color="#18191e" roughness={0.42} metalness={0.78} />
      </mesh>

      {/* Display panel housing */}
      <group position={[0, MONITOR_CENTER_Y, 0]}>
        {/* Outer aluminum chassis */}
        <mesh geometry={resources.bodyGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#121318"
            roughness={0.34}
            metalness={0.72}
          />
        </mesh>

        {/* Bottom chin hairline brass accent */}
        <mesh position={[0, -(MONITOR_SCREEN_H / 2) - 0.018, 0.023]}>
          <boxGeometry args={[0.14, 0.006, 0.002]} />
          <meshStandardMaterial color="#c6a86b" roughness={0.25} metalness={0.94} />
        </mesh>

        {/* Live animated Python IDE display plane */}
        <mesh position={[0, 0.006, 0.0235]}>
          <planeGeometry args={[MONITOR_SCREEN_W, MONITOR_SCREEN_H]} />
          <meshStandardMaterial
            ref={screenMatRef}
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={0}
            roughness={0.22}
            metalness={0.04}
          />
        </mesh>

        {/* Subtle anti-glare glass specular layer */}
        <mesh position={[0, 0.006, 0.025]}>
          <planeGeometry args={[MONITOR_SCREEN_W, MONITOR_SCREEN_H]} />
          <meshPhysicalMaterial
            color="#e8f0ff"
            transparent
            opacity={0.04}
            roughness={0.08}
            metalness={0.0}
            clearcoat={0.9}
            clearcoatRoughness={0.12}
            depthWrite={false}
          />
        </mesh>

        {/* Monitor LED lightbar mounted centered on top bezel */}
        <group position={[0, MONITOR_SCREEN_H / 2 + 0.056, 0.036]}>
          {/* Clip mount */}
          <mesh position={[0, -0.018, -0.03]} castShadow>
            <boxGeometry args={[0.09, 0.042, 0.068]} />
            <meshStandardMaterial color="#18191e" roughness={0.4} metalness={0.8} />
          </mesh>
          {/* Cylindrical anodized lightbar */}
          <mesh geometry={resources.lightBarGeo} rotation={[0, 0, Math.PI / 2]} castShadow>
            <meshStandardMaterial color="#1a1b20" roughness={0.28} metalness={0.88} />
          </mesh>
          {/* Warm diffuser underside emitting toward keyboard */}
          <mesh position={[0, -0.015, 0.006]} rotation={[Math.PI / 2.2, 0, 0]}>
            <planeGeometry args={[0.64, 0.012]} />
            <meshStandardMaterial
              ref={lightBarRef}
              color="#ffe5b8"
              emissive="#ffdfa8"
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Soft RGB bias glow halo projected onto slatted back wall */}
        <mesh position={[0, 0.04, -0.58]}>
          <planeGeometry args={[3.4, 1.85]} />
          <meshBasicMaterial
            ref={biasGlowRef}
            map={resources.biasTex}
            color="#d8b26a"
            transparent
            opacity={0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  )
}

export function GamingMouse() {
  const scrollGlowRef = useRef(null)
  const underglowRef = useRef(null)

  const resources = useMemo(() => {
    const shellGeo = new RoundedBoxGeometry(0.145, 0.062, 0.27, 4, 0.028)
    // Sculpt arched ergonomic palm profile.
    const pos = shellGeo.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      const z = pos.getZ(i)
      const y = pos.getY(i)
      if (y > 0) {
        const arch = Math.cos((z / 0.145) * 1.15) * 0.022
        const taper = z < 0 ? 1 + z * 0.65 : 1 - z * 0.35
        pos.setY(i, y + arch)
        pos.setX(i, pos.getX(i) * Math.max(0.76, Math.min(1.06, taper)))
      }
    }
    shellGeo.computeVertexNormals()
    return { shellGeo }
  }, [])

  useEffect(() => {
    return () => {
      resources.shellGeo.dispose()
    }
  }, [resources])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    _rgbColor.setHSL((0.1 + t * 0.06) % 1, 0.72, 0.62)
    if (scrollGlowRef.current) {
      scrollGlowRef.current.emissive.copy(_rgbColor)
    }
    if (underglowRef.current) {
      underglowRef.current.emissive.copy(_rgbColor)
    }
  })

  return (
    <group position={MOUSE_POS} rotation={[0, -0.08, 0]}>
      {/* Base PTFE skates plate flush on desk mat */}
      <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.125, 0.016, 0.23]} />
        <meshStandardMaterial color="#0e0e11" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Subtle RGB bottom underglow lip */}
      <mesh position={[0, 0.013, 0]}>
        <boxGeometry args={[0.132, 0.004, 0.238]} />
        <meshStandardMaterial
          ref={underglowRef}
          color="#d8b26a"
          emissive="#d8b26a"
          emissiveIntensity={1.25}
          toneMapped={false}
        />
      </mesh>

      {/* Contoured matte obsidian ergonomic shell */}
      <mesh geometry={resources.shellGeo} position={[0, 0.038, 0.005]} castShadow receiveShadow>
        <meshStandardMaterial color="#17171c" roughness={0.44} metalness={0.12} />
      </mesh>

      {/* Split left/right click seam accent */}
      <mesh position={[0, 0.066, -0.066]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.004, 0.01, 0.11]} />
        <meshStandardMaterial color="#070709" roughness={0.85} />
      </mesh>

      {/* Knurled rubberized scroll wheel with illuminated ring */}
      <mesh position={[0, 0.072, -0.072]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.018, 20]} />
        <meshStandardMaterial color="#121216" roughness={0.86} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.072, -0.072]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.0185, 0.0022, 8, 24]} />
        <meshStandardMaterial
          ref={scrollGlowRef}
          color="#5ec8ff"
          emissive="#5ec8ff"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* Sculpted gold DPI accent button */}
      <mesh position={[0, 0.073, -0.025]}>
        <boxGeometry args={[0.014, 0.006, 0.022]} />
        <meshStandardMaterial color="#c6a86b" roughness={0.28} metalness={0.92} />
      </mesh>

      {/* Side thumb buttons */}
      <mesh position={[-0.072, 0.044, -0.03]}>
        <boxGeometry args={[0.009, 0.013, 0.036]} />
        <meshStandardMaterial color="#25262e" roughness={0.38} metalness={0.62} />
      </mesh>
      <mesh position={[-0.072, 0.044, 0.018]}>
        <boxGeometry args={[0.009, 0.013, 0.036]} />
        <meshStandardMaterial color="#25262e" roughness={0.38} metalness={0.62} />
      </mesh>
    </group>
  )
}

export function PCTower({ isSoftwareGl = false }) {
  const frontStripRef = useRef(null)
  const gpuBarRef = useRef(null)
  const ramRefs = useRef([])
  const aioRingRef = useRef(null)

  const resources = useMemo(() => {
    // Braided AIO liquid-cooling tubes curving from CPU block to top radiator.
    const tubeA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.72, -0.02),
      new THREE.Vector3(-0.08, 0.84, 0.08),
      new THREE.Vector3(-0.05, 0.96, 0.2),
      new THREE.Vector3(0.0, 1.04, 0.22),
    ])
    const tubeB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.68, -0.02),
      new THREE.Vector3(-0.06, 0.79, 0.12),
      new THREE.Vector3(-0.02, 0.94, 0.24),
      new THREE.Vector3(0.02, 1.04, 0.26),
    ])
    return {
      tubeGeoA: new THREE.TubeGeometry(tubeA, 32, 0.011, 8, false),
      tubeGeoB: new THREE.TubeGeometry(tubeB, 32, 0.011, 8, false),
    }
  }, [])

  useEffect(() => {
    return () => {
      resources.tubeGeoA.dispose()
      resources.tubeGeoB.dispose()
    }
  }, [resources])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    _rgbColor.setHSL((0.08 + t * 0.05) % 1, 0.75, 0.62)
    if (frontStripRef.current) frontStripRef.current.emissive.copy(_rgbColor)
    if (gpuBarRef.current) gpuBarRef.current.emissive.copy(_rgbColor)
    if (aioRingRef.current) {
      aioRingRef.current.emissive.setHSL((0.55 + Math.sin(t * 0.4) * 0.08) % 1, 0.85, 0.64)
    }
    ramRefs.current.forEach((mat, idx) => {
      if (mat) {
        mat.emissive.setHSL((0.09 + idx * 0.11 + t * 0.12) % 1, 0.8, 0.62)
      }
    })
  })

  const towerW = 0.5
  const towerH = 1.12
  const towerD = 0.96
  const footH = 0.048

  return (
    <group position={PC_POS} rotation={[0, PC_ROT_Y, 0]}>
      {/* Four machined aluminum case feet flush on desk */}
      {[
        [-0.19, footH / 2, -0.37],
        [0.19, footH / 2, -0.37],
        [-0.19, footH / 2, 0.37],
        [0.19, footH / 2, 0.37],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow receiveShadow>
          <cylinderGeometry args={[0.042, 0.046, footH, 18]} />
          <meshStandardMaterial color="#b4955d" roughness={0.28} metalness={0.92} />
        </mesh>
      ))}

      {/* Main chassis group elevated onto feet */}
      <group position={[0, footH, 0]}>
        {/* Back/Right steel panel (solid side away from camera) */}
        <mesh position={[towerW / 2 - 0.015, towerH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, towerH, towerD]} />
          <meshStandardMaterial color="#121318" roughness={0.44} metalness={0.72} />
        </mesh>

        {/* Bottom steel deck + PSU shroud */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[towerW - 0.02, 0.28, towerD - 0.02]} />
          <meshStandardMaterial color="#101116" roughness={0.5} metalness={0.55} />
        </mesh>

        {/* Chamfered gold emblem stripe along PSU shroud */}
        <mesh position={[-towerW / 2 + 0.015, 0.22, 0.08]}>
          <boxGeometry args={[0.008, 0.018, 0.42]} />
          <meshStandardMaterial color="#c6a86b" roughness={0.24} metalness={0.94} />
        </mesh>

        {/* Top ventilation chassis frame */}
        <mesh position={[0, towerH - 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[towerW, 0.04, towerD]} />
          <meshStandardMaterial color="#14151b" roughness={0.38} metalness={0.78} />
        </mesh>

        {/* Rear chassis panel */}
        <mesh position={[0, towerH / 2, -towerD / 2 + 0.015]} castShadow>
          <boxGeometry args={[towerW, towerH, 0.03]} />
          <meshStandardMaterial color="#111217" roughness={0.48} metalness={0.68} />
        </mesh>

        {/* Front dark mesh bezel + vertical RGB light accent bar */}
        <mesh position={[0, towerH / 2, towerD / 2 - 0.022]} castShadow receiveShadow>
          <boxGeometry args={[towerW, towerH, 0.044]} />
          <meshStandardMaterial color="#14151c" roughness={0.52} metalness={0.55} />
        </mesh>
        <mesh position={[-towerW / 2 + 0.012, towerH / 2, towerD / 2 + 0.004]}>
          <boxGeometry args={[0.014, towerH - 0.12, 0.008]} />
          <meshStandardMaterial
            ref={frontStripRef}
            color="#e2b15b"
            emissive="#e2b15b"
            emissiveIntensity={1.65}
            toneMapped={false}
          />
        </mesh>

        {/* Internal ATX motherboard & VRM heatsink blocks */}
        <mesh position={[towerW / 2 - 0.055, 0.65, -0.06]}>
          <boxGeometry args={[0.026, 0.62, 0.56]} />
          <meshStandardMaterial color="#171921" roughness={0.56} metalness={0.32} />
        </mesh>
        <mesh position={[towerW / 2 - 0.085, 0.78, -0.24]}>
          <boxGeometry args={[0.055, 0.24, 0.12]} />
          <meshStandardMaterial color="#2a2d36" roughness={0.28} metalness={0.86} />
        </mesh>

        {/* 4 glowing DDR5 RAM DIMMs */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[towerW / 2 - 0.095, 0.76, 0.06 + i * 0.026]}>
            <mesh>
              <boxGeometry args={[0.06, 0.19, 0.012]} />
              <meshStandardMaterial color="#1e2028" roughness={0.34} metalness={0.78} />
            </mesh>
            <mesh position={[-0.032, 0, 0]}>
              <boxGeometry args={[0.008, 0.185, 0.011]} />
              <meshStandardMaterial
                ref={(el) => {
                  ramRefs.current[i] = el
                }}
                color="#e8c882"
                emissive="#e8c882"
                emissiveIntensity={1.7}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {/* AIO liquid cooler CPU pump block with infinity ring */}
        <group position={[towerW / 2 - 0.105, 0.73, -0.07]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh>
            <cylinderGeometry args={[0.082, 0.086, 0.075, 28]} />
            <meshStandardMaterial color="#14161c" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.054, 0.007, 10, 32]} />
            <meshStandardMaterial
              ref={aioRingRef}
              color="#63cbff"
              emissive="#63cbff"
              emissiveIntensity={1.9}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Braided coolant hoses */}
        <mesh geometry={resources.tubeGeoA} position={[towerW / 2 - 0.12, 0.0, 0]}>
          <meshStandardMaterial color="#1d1e24" roughness={0.8} metalness={0.12} />
        </mesh>
        <mesh geometry={resources.tubeGeoB} position={[towerW / 2 - 0.12, 0.0, 0]}>
          <meshStandardMaterial color="#1d1e24" roughness={0.8} metalness={0.12} />
        </mesh>

        {/* Horizontally mounted triple-fan RTX-style GPU */}
        <group position={[0.02, 0.49, -0.04]}>
          <mesh castShadow>
            <boxGeometry args={[0.25, 0.095, 0.62]} />
            <meshStandardMaterial color="#1a1c24" roughness={0.32} metalness={0.82} />
          </mesh>
          {/* Glowing side edge lightbar */}
          <mesh position={[-0.128, 0.022, 0]}>
            <boxGeometry args={[0.008, 0.016, 0.44]} />
            <meshStandardMaterial
              ref={gpuBarRef}
              color="#5ec8ff"
              emissive="#5ec8ff"
              emissiveIntensity={1.65}
              toneMapped={false}
            />
          </mesh>
          {/* Brushed top backplate */}
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.245, 0.008, 0.61]} />
            <meshStandardMaterial color="#2a2d38" roughness={0.28} metalness={0.9} />
          </mesh>
        </group>

        {/* 3 Front intake spinning RGB fans */}
        <CoolingFan position={[0, 0.27, towerD / 2 - 0.09]} color="#e2b15b" spinSpeed={5.2} />
        <CoolingFan position={[0, 0.54, towerD / 2 - 0.09]} color="#5ec8ff" spinSpeed={5.8} />
        <CoolingFan position={[0, 0.81, towerD / 2 - 0.09]} color="#e2b15b" spinSpeed={5.4} />

        {/* 1 Rear exhaust fan */}
        <CoolingFan position={[0, 0.78, -towerD / 2 + 0.07]} radius={0.088} color="#5ec8ff" spinSpeed={6.2} />

        {/* 2 Top radiator exhaust fans */}
        <CoolingFan
          position={[0, towerH - 0.075, -0.08]}
          rotation={[Math.PI / 2, 0, 0]}
          radius={0.092}
          color="#e2b15b"
          spinSpeed={4.8}
        />
        <CoolingFan
          position={[0, towerH - 0.075, 0.16]}
          rotation={[Math.PI / 2, 0, 0]}
          radius={0.092}
          color="#5ec8ff"
          spinSpeed={4.8}
        />

        {/* Subtle warm-cool interior ambient light pool inside glass case */}
        <pointLight position={[-0.08, 0.66, 0.05]} intensity={1.1} distance={1.6} decay={2} color="#8ad2ff" />

        {/* Smoked tempered glass side panel (sorted cleanly with depthWrite=false) */}
        <mesh position={[-towerW / 2 + 0.008, towerH / 2, 0]} renderOrder={5}>
          <boxGeometry args={[0.012, towerH - 0.04, towerD - 0.05]} />
          <meshPhysicalMaterial
            color="#1e2430"
            transparent
            opacity={isSoftwareGl ? 0.24 : 0.2}
            roughness={0.06}
            metalness={0.1}
            clearcoat={1.0}
            clearcoatRoughness={0.08}
            depthWrite={false}
          />
        </mesh>

        {/* Glass corner thumbscrews */}
        {[
          [-towerW / 2 + 0.002, 0.09, -towerD / 2 + 0.07],
          [-towerW / 2 + 0.002, 0.09, towerD / 2 - 0.07],
          [-towerW / 2 + 0.002, towerH - 0.09, -towerD / 2 + 0.07],
          [-towerW / 2 + 0.002, towerH - 0.09, towerD / 2 - 0.07],
        ].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.016, 0.016, 0.012, 16]} />
            <meshStandardMaterial color="#c6a86b" roughness={0.22} metalness={0.94} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function StudioSpeaker({ position, rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Isolation foot pad */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.21, 0.024, 0.24]} />
        <meshStandardMaterial color="#111114" roughness={0.82} metalness={0.12} />
      </mesh>
      {/* Matte acoustic cabinet */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.34, 0.22]} />
        <meshStandardMaterial color="#18191f" roughness={0.56} metalness={0.2} />
      </mesh>
      {/* Gold-cone woofer */}
      <mesh position={[0, 0.13, 0.112]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.064, 0.008, 10, 28]} />
        <meshStandardMaterial color="#0d0e12" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.13, 0.106]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.056, 0.022, 0.024, 24]} />
        <meshStandardMaterial color="#a98a4e" roughness={0.36} metalness={0.72} />
      </mesh>
      {/* Silk tweeter */}
      <mesh position={[0, 0.275, 0.112]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.032, 0.012, 20]} />
        <meshStandardMaterial color="#272933" roughness={0.42} metalness={0.62} />
      </mesh>
    </group>
  )
}

export function StudioDeskEnvironment({ maxAnisotropy = 4 }) {
  const resources = useMemo(() => {
    const walnut = createWalnutDeskTextures(maxAnisotropy)
    const matTex = createDeskMatTextures(maxAnisotropy)
    const shadowTex = createRadialShadowTexture()
    const matGeo = new RoundedBoxGeometry(MAT_WIDTH, MAT_THICKNESS, MAT_DEPTH, 2, 0.004)
    return { walnut, matTex, shadowTex, matGeo }
  }, [maxAnisotropy])

  useEffect(() => {
    return () => {
      resources.walnut.map.dispose()
      resources.walnut.roughnessMap.dispose()
      resources.matTex.map.dispose()
      resources.shadowTex.dispose()
      resources.matGeo.dispose()
    }
  }, [resources])

  // Acoustic slatted vertical dark oak wall behind desk for real architectural depth.
  const slatCount = 34
  const slats = useMemo(() => {
    const arr = []
    for (let i = 0; i < slatCount; i += 1) {
      arr.push(-4.2 + i * 0.255)
    }
    return arr
  }, [])

  return (
    <group>
      {/* Smoked walnut desktop slab flush with Y = 0 on top surface */}
      <mesh position={[0, DESK_TOP_Y - DESK_THICKNESS / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[DESK_WIDTH, DESK_THICKNESS, DESK_DEPTH]} />
        <meshStandardMaterial
          map={resources.walnut.map}
          roughnessMap={resources.walnut.roughnessMap}
          roughness={0.58}
          metalness={0.08}
        />
      </mesh>

      {/* Subtle chamfered dark brass front edge inlay strip */}
      <mesh position={[0, DESK_TOP_Y - 0.015, DESK_DEPTH / 2 + 0.002]}>
        <boxGeometry args={[DESK_WIDTH, 0.012, 0.005]} />
        <meshStandardMaterial color="#8f7241" roughness={0.34} metalness={0.86} />
      </mesh>

      {/* Matte architectural steel desk legs */}
      {[-1.95, 1.95].map((x) => (
        <mesh key={x} position={[x, -0.78, -0.1]} receiveShadow>
          <boxGeometry args={[0.12, 1.48, 0.85]} />
          <meshStandardMaterial color="#0f1014" roughness={0.62} metalness={0.65} />
        </mesh>
      ))}

      {/* Extended woven cordura desk mat */}
      <mesh geometry={resources.matGeo} position={MAT_POS} receiveShadow>
        <meshStandardMaterial
          map={resources.matTex.map}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* Soft contact shadow grounding beneath keyboard, mouse, monitor base & PC tower */}
      <mesh position={[-0.26, DESK_TOP_Y + 0.009, 0.35]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[1.65, 0.72]} />
        <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.48} depthWrite={false} />
      </mesh>
      <mesh position={[0.64, DESK_TOP_Y + 0.009, 0.36]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[0.38, 0.5]} />
        <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <mesh position={[MONITOR_POS[0], DESK_TOP_Y + 0.002, MONITOR_POS[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[0.92, 0.58]} />
        <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh position={[PC_POS[0], DESK_TOP_Y + 0.002, PC_POS[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[1.1, 1.4]} />
        <meshBasicMaterial map={resources.shadowTex} transparent opacity={0.6} depthWrite={false} />
      </mesh>

      {/* Compact brushed studio monitor speakers flanking the display */}
      <StudioSpeaker position={SPEAKER_LEFT_POS} rotationY={0.28} />
      <StudioSpeaker position={SPEAKER_RIGHT_POS} rotationY={-0.28} />

      {/* Minimalist matte-black ceramic espresso mug on left side */}
      <group position={[-1.08, DESK_TOP_Y, 0.44]}>
        <mesh position={[0, 0.068, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.056, 0.048, 0.136, 24]} />
          <meshStandardMaterial color="#1b1a1c" roughness={0.68} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.132, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.049, 20]} />
          <meshStandardMaterial color="#2c1d13" roughness={0.2} metalness={0.05} />
        </mesh>
        <mesh position={[-0.06, 0.072, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.034, 0.008, 10, 18, Math.PI]} />
          <meshStandardMaterial color="#1b1a1c" roughness={0.68} metalness={0.08} />
        </mesh>
      </group>

      {/* Architectural slatted acoustic dark wood back wall */}
      <mesh position={[0, 1.2, WALL_Z - 0.06]} receiveShadow>
        <planeGeometry args={[14, 7]} />
        <meshStandardMaterial color="#0b0c10" roughness={0.94} metalness={0.02} />
      </mesh>
      {slats.map((x, idx) => (
        <mesh key={idx} position={[x, 1.2, WALL_Z]} receiveShadow>
          <boxGeometry args={[0.11, 5.2, 0.048]} />
          <meshStandardMaterial color="#1c1612" roughness={0.72} metalness={0.08} />
        </mesh>
      ))}
    </group>
  )
}

function createLedBeamTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, 'rgba(255, 232, 184, 0.55)')
  grad.addColorStop(0.45, 'rgba(255, 224, 168, 0.16)')
  grad.addColorStop(1, 'rgba(255, 224, 168, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)

  // Soft horizontal falloff on left and right edges
  const sideGrad = ctx.createLinearGradient(0, 0, 256, 0)
  sideGrad.addColorStop(0, 'rgba(0,0,0,1)')
  sideGrad.addColorStop(0.18, 'rgba(0,0,0,0)')
  sideGrad.addColorStop(0.82, 'rgba(0,0,0,0)')
  sideGrad.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = sideGrad
  ctx.fillRect(0, 0, 256, 256)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

// Real 3D studio LED pendant light mounted up above the PC tower & desk wall.
export function StudioOverheadPCLED() {
  const [lit, setLit] = useState(true)
  const levelRef = useRef(1)
  const diffuserMatRef = useRef(null)
  const edgeAccentMatRef = useRef(null)
  const wallStripMatRef = useRef(null)
  const beamMatRef = useRef(null)
  const overheadLightRef = useRef(null)
  const wallLightRef = useRef(null)

  const resources = useMemo(() => {
    const housingGeo = new RoundedBoxGeometry(1.18, 0.044, 0.095, 3, 0.01)
    const beamTex = createLedBeamTexture()
    return { housingGeo, beamTex }
  }, [])

  useEffect(() => {
    return () => {
      resources.housingGeo.dispose()
      resources.beamTex.dispose()
    }
  }, [resources])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const target = lit ? 1 : 0
    levelRef.current = THREE.MathUtils.damp(levelRef.current, target, 9, dt)
    const lvl = levelRef.current

    if (diffuserMatRef.current) {
      diffuserMatRef.current.emissiveIntensity = lvl * 2.55
    }
    if (edgeAccentMatRef.current) {
      edgeAccentMatRef.current.emissiveIntensity = lvl * 1.45
    }
    if (wallStripMatRef.current) {
      wallStripMatRef.current.emissiveIntensity = lvl * 1.75
    }
    if (beamMatRef.current) {
      beamMatRef.current.opacity = lvl * 0.22
    }
    if (overheadLightRef.current) {
      overheadLightRef.current.intensity = lvl * 4.2
    }
    if (wallLightRef.current) {
      wallLightRef.current.intensity = lvl * 1.9
    }
  })

  const toggleFixture = (e) => {
    e.stopPropagation()
    setLit((prev) => !prev)
    try {
      playKeyClick({ isEnter: false, variant: 'key' })
    } catch {
      // Optional sound cue
    }
  }

  // Anchored up above the PC tower & right studio bay, projecting down onto the PC
  const barPos = [1.26, 1.56, -0.34]

  return (
    <group>
      {/* Overhead Linear LED Bar Assembly (clickable directly in 3D without UI buttons) */}
      <group
        position={barPos}
        rotation={[0, -0.18, 0]}
        onClick={toggleFixture}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        {/* Twin CNC wall-mount cantilever arms back to the acoustic wood wall */}
        {[-0.42, 0.42].map((armX) => (
          <group key={armX} position={[armX, 0, -0.42]}>
            {/* Wall flange plate */}
            <mesh position={[0, 0, -0.4]}>
              <boxGeometry args={[0.065, 0.085, 0.026]} />
              <meshStandardMaterial color="#181a22" roughness={0.32} metalness={0.85} />
            </mesh>
            {/* Brass mounting collar */}
            <mesh position={[0, 0, -0.37]}>
              <cylinderGeometry args={[0.02, 0.02, 0.024, 16]} />
              <meshStandardMaterial color="#c6a86b" roughness={0.24} metalness={0.94} />
            </mesh>
            {/* Cantilever square steel strut */}
            <mesh position={[0, 0, 0.01]} castShadow>
              <boxGeometry args={[0.022, 0.022, 0.82]} />
              <meshStandardMaterial color="#15171e" roughness={0.34} metalness={0.82} />
            </mesh>
          </group>
        ))}

        {/* Brushed aluminum luminaire body */}
        <mesh geometry={resources.housingGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#14161c" roughness={0.28} metalness={0.86} />
        </mesh>

        {/* Top architectural brass heatsink trim & end caps */}
        <mesh position={[0, 0.024, 0]}>
          <boxGeometry args={[1.1, 0.006, 0.042]} />
          <meshStandardMaterial color="#c6a86b" roughness={0.22} metalness={0.94} />
        </mesh>
        {[-0.592, 0.592].map((capX) => (
          <mesh key={capX} position={[capX, 0, 0]}>
            <boxGeometry args={[0.014, 0.046, 0.098]} />
            <meshStandardMaterial color="#c6a86b" roughness={0.24} metalness={0.92} />
          </mesh>
        ))}

        {/* Front hairline cyan/ice LED indicator strip */}
        <mesh position={[0, 0.004, 0.049]}>
          <boxGeometry args={[1.08, 0.005, 0.004]} />
          <meshStandardMaterial
            ref={edgeAccentMatRef}
            color="#80d4ff"
            emissive="#80d4ff"
            emissiveIntensity={1.45}
            toneMapped={false}
          />
        </mesh>

        {/* Main warm-studio polycarbonate LED diffuser lens pointing down onto the PC */}
        <mesh position={[0, -0.023, 0.004]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.1, 0.068]} />
          <meshStandardMaterial
            ref={diffuserMatRef}
            color="#fff2d2"
            emissive="#ffdfa6"
            emissiveIntensity={2.55}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Soft volumetric downward light veil onto PC tower & desk */}
        <mesh position={[0, -0.52, 0.04]} rotation={[0.1, 0, 0]}>
          <planeGeometry args={[1.16, 0.96]} />
          <meshBasicMaterial
            ref={beamMatRef}
            map={resources.beamTex}
            color="#ffe5b4"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Real 3D Three.js Light Source illuminating PC tower, GPU, glass & desk */}
        <pointLight
          ref={overheadLightRef}
          position={[0.12, -0.1, 0.08]}
          intensity={4.2}
          distance={3.8}
          decay={2}
          color="#ffe3b0"
        />
      </group>

      {/* Vertical studio LED light bar tucked up on the wood wall right behind the PC tower */}
      <group
        position={[1.76, 1.05, WALL_Z + 0.036]}
        onClick={toggleFixture}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        <mesh>
          <boxGeometry args={[0.026, 1.18, 0.018]} />
          <meshStandardMaterial color="#14161c" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.011]}>
          <boxGeometry args={[0.012, 1.12, 0.008]} />
          <meshStandardMaterial
            ref={wallStripMatRef}
            color="#80d4ff"
            emissive="#64c8ff"
            emissiveIntensity={1.75}
            toneMapped={false}
          />
        </mesh>
        <pointLight
          ref={wallLightRef}
          position={[-0.08, 0.12, 0.18]}
          intensity={1.9}
          distance={2.6}
          decay={2}
          color="#74caff"
        />
      </group>
    </group>
  )
}
