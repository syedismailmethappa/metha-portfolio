import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as THREE from 'three'
import { buildKeyLayout, KB_POS, KB_TILT, KEY_UNIT } from './layout'
import { playKeyClick } from './sound'
import { createBrushedMetalTexture, createKeycapLegendTexture } from './textures'

const _color = new THREE.Color()
const _emissive = new THREE.Color()
const _flashWhite = new THREE.Color('#fff7e2')
const _enterGold = new THREE.Color('#f6cf7a')

// Tasteful luxury RGB gradient stops (gold -> amber -> teal -> sapphire -> gold).
const RGB_STOPS = [
  new THREE.Color('#e2b15b'),
  new THREE.Color('#f08a4b'),
  new THREE.Color('#2fb8c9'),
  new THREE.Color('#5a7ef5'),
  new THREE.Color('#e2b15b'),
]

function sampleRgbWave(t, out) {
  const wrapped = ((t % 1) + 1) % 1
  const scaled = wrapped * (RGB_STOPS.length - 1)
  const idx = Math.floor(scaled)
  const frac = scaled - idx
  const a = RGB_STOPS[idx]
  const b = RGB_STOPS[Math.min(idx + 1, RGB_STOPS.length - 1)]
  return out.lerpColors(a, b, frac)
}

function createCoiledCableCurve() {
  const pts = []
  pts.push(new THREE.Vector3(-0.36, 0.04, -0.25))
  pts.push(new THREE.Vector3(-0.36, 0.018, -0.34))
  const coilTurns = 11
  const coilSteps = coilTurns * 10
  const startX = -0.34
  const endX = 0.08
  const coilZ = -0.39
  const coilRadius = 0.022
  for (let i = 0; i <= coilSteps; i += 1) {
    const u = i / coilSteps
    const angle = u * coilTurns * Math.PI * 2
    pts.push(
      new THREE.Vector3(
        startX + (endX - startX) * u,
        coilRadius + 0.002 + Math.sin(angle) * coilRadius * 0.65,
        coilZ + Math.cos(angle) * coilRadius,
      ),
    )
  }
  pts.push(new THREE.Vector3(0.24, 0.016, -0.39))
  pts.push(new THREE.Vector3(0.28, 0.016, -0.58))
  pts.push(new THREE.Vector3(0.18, 0.016, -0.88))
  return new THREE.CatmullRomCurve3(pts)
}

function createKeycapBodyGeometry(width, height, depth) {
  const geo = new RoundedBoxGeometry(width, height, depth, 2, 0.0065)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i)
    if (y > 0) {
      const topT = y / (height / 2)
      const shrinkX = 1 - topT * 0.14
      const shrinkZ = 1 - topT * 0.18
      pos.setX(i, pos.getX(i) * shrinkX)
      pos.setZ(i, pos.getZ(i) * shrinkZ)
    }
  }
  geo.computeVertexNormals()
  return geo
}

export default function MechanicalKeyboard({
  typingStateRef,
  maxAnisotropy = 4,
  gateActive = false,
  onEnterPressed,
  onAnyKeyPressed,
}) {
  const { keys, totalWidth, totalDepth } = useMemo(() => buildKeyLayout(), [])

  const keyGroupRefs = useRef([])
  const keyLedRefs = useRef([])
  const keyDepressRef = useRef(new Float32Array(keys.length))
  const keyFlashRef = useRef(new Float32Array(keys.length))
  const hoveredIdxRef = useRef(-1)
  const enterBeaconRef = useRef(null)
  const underglowMatRef = useRef(null)
  const rearLedMatRef = useRef(null)

  const caseWidth = totalWidth + 0.095
  const caseDepth = totalDepth + 0.095
  const caseHeight = 0.068

  const enterKey = useMemo(() => keys.find((k) => k.code === 'Enter'), [keys])

  const codeToIndices = useMemo(() => {
    const map = new Map()
    keys.forEach((k) => {
      if (!map.has(k.code)) map.set(k.code, [])
      map.get(k.code).push(k.index)
    })
    return map
  }, [keys])

  const resources = useMemo(() => {
    const brushedMetal = createBrushedMetalTexture(maxAnisotropy)
    const caseGeo = new RoundedBoxGeometry(caseWidth, caseHeight, caseDepth, 4, 0.014)
    const bezelGeo = new RoundedBoxGeometry(caseWidth + 0.008, 0.012, caseDepth + 0.008, 3, 0.006)
    const plateGeo = new THREE.BoxGeometry(totalWidth + 0.025, 0.008, totalDepth + 0.025)
    const cableCurve = createCoiledCableCurve()
    const cableGeo = new THREE.TubeGeometry(cableCurve, 180, 0.0068, 8, false)
    const capCache = new Map()
    const legendTextures = []
    const keyGeos = []

    const capMaterials = keys.map((k) => {
      const isEnter = k.code === 'Enter'
      const tex = createKeycapLegendTexture(k.legend, k.variant, maxAnisotropy)
      legendTextures.push(tex)
      const cacheKey = `${k.width.toFixed(4)}-${k.height.toFixed(4)}-${k.depth.toFixed(4)}`
      if (!capCache.has(cacheKey)) {
        const g = createKeycapBodyGeometry(k.width, k.height, k.depth)
        capCache.set(cacheKey, g)
        keyGeos.push(g)
      }
      const baseColor = isEnter
        ? '#b88635'
        : k.variant === 'accent'
          ? '#3a2b18'
          : k.variant === 'mod'
            ? '#131317'
            : '#19191f'
      const bodyMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: isEnter ? new THREE.Color('#c6923a') : new THREE.Color('#000000'),
        emissiveIntensity: isEnter ? 0.45 : 0,
        roughness: isEnter ? 0.24 : k.variant === 'accent' ? 0.34 : 0.48,
        metalness: isEnter ? 0.56 : k.variant === 'accent' ? 0.32 : 0.08,
      })
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(isEnter ? '#ffdf93' : k.variant === 'accent' ? '#d8b26a' : '#8ac6f2'),
        emissiveMap: tex,
        emissiveIntensity: isEnter ? 1.2 : 0.45,
        roughness: isEnter ? 0.28 : 0.42,
        metalness: isEnter ? 0.2 : 0.06,
      })
      return {
        geo: capCache.get(cacheKey),
        bodyMat,
        topMat,
        topW: k.width * (isEnter ? 0.84 : 0.78),
        topD: k.depth * (isEnter ? 0.8 : 0.72),
      }
    })

    const switchStemGeo = new THREE.BoxGeometry(KEY_UNIT * 0.46, 0.022, KEY_UNIT * 0.46)
    const ledPadGeo = new THREE.PlaneGeometry(KEY_UNIT * 0.76, KEY_UNIT * 0.76)

    return {
      brushedMetal,
      caseGeo,
      bezelGeo,
      plateGeo,
      cableGeo,
      capMaterials,
      legendTextures,
      keyGeos,
      switchStemGeo,
      ledPadGeo,
    }
  }, [caseDepth, caseHeight, caseWidth, keys, maxAnisotropy, totalDepth, totalWidth])

  useEffect(() => {
    return () => {
      document.body.style.cursor = ''
      resources.brushedMetal.dispose()
      resources.caseGeo.dispose()
      resources.bezelGeo.dispose()
      resources.plateGeo.dispose()
      resources.cableGeo.dispose()
      resources.switchStemGeo.dispose()
      resources.ledPadGeo.dispose()
      resources.keyGeos.forEach((g) => g.dispose())
      resources.legendTextures.forEach((t) => t.dispose())
      resources.capMaterials.forEach((m) => {
        m.bodyMat.dispose()
        m.topMat.dispose()
      })
    }
  }, [resources])

  // Clear pointer cursor cleanly if gate deactivates while hovering.
  useEffect(() => {
    if (!gateActive) {
      document.body.style.cursor = ''
      hoveredIdxRef.current = -1
    }
  }, [gateActive])

  const triggerPhysicalKey = (key) => {
    const isEnter = key.code === 'Enter'
    keyDepressRef.current[key.index] = 1.0
    keyFlashRef.current[key.index] = 1.0
    playKeyClick({ isEnter })
    onAnyKeyPressed?.(key)
    if (isEnter && gateActive) {
      onEnterPressed?.()
    }
  }

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime

    // Process any newly triggered physical keystrokes from the Python typing engine.
    const queue = typingStateRef?.current?.pendingKeys
    if (queue && queue.length > 0) {
      while (queue.length > 0) {
        const code = queue.shift()
        const indices = codeToIndices.get(code)
        if (indices && indices.length > 0) {
          const idx = indices[0]
          keyDepressRef.current[idx] = 1.0
          keyFlashRef.current[idx] = 1.0
        }
      }
    }

    const baseY = caseHeight / 2 + 0.008
    const hoveredIdx = hoveredIdxRef.current

    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i]
      const isEnter = k.code === 'Enter'
      const isHovered = hoveredIdx === i

      const depress = keyDepressRef.current[i]
      const flash = keyFlashRef.current[i]

      const nextDepress = depress > 0.001 ? Math.max(0, depress - dt * (isEnter ? 5.6 : 7.8)) : 0
      const nextFlash = flash > 0.001 ? Math.max(0, flash - dt * 2.4) : 0
      keyDepressRef.current[i] = nextDepress
      keyFlashRef.current[i] = nextFlash

      const group = keyGroupRefs.current[i]
      if (group) {
        const travel = Math.sin(Math.min(1, nextDepress * 1.15) * Math.PI * 0.5) * (isEnter ? 0.04 : 0.032)
        const hoverLift = isHovered ? 0.008 : 0
        // Slight floating breath on the Enter key while waiting on the keyboard gate.
        const enterLift = isEnter && gateActive ? 0.006 + Math.sin(t * 2.8) * 0.003 : 0
        group.position.y = baseY + k.height / 2 - travel + hoverLift + enterLift
      }

      const cap = resources.capMaterials[i]
      if (isEnter && cap) {
        const pulse = gateActive ? 0.68 + Math.sin(t * 3.1) * 0.25 : 0.36
        const boost = isHovered ? 0.45 : 0
        cap.bodyMat.emissiveIntensity = pulse + boost + nextFlash * 0.8
        cap.topMat.emissiveIntensity = 1.1 + pulse * 0.75 + boost + nextFlash * 1.2
      } else if (cap && isHovered) {
        cap.topMat.emissiveIntensity = 1.0
      } else if (cap) {
        cap.topMat.emissiveIntensity = k.variant === 'accent' ? 0.55 : 0.45
      }

      const led = keyLedRefs.current[i]
      if (led) {
        if (isEnter && gateActive) {
          const glow = 1.85 + Math.sin(t * 3.1) * 0.55 + (isHovered ? 0.8 : 0) + nextFlash * 2.2
          led.color.copy(_enterGold)
          led.emissive.copy(_enterGold)
          led.emissiveIntensity = glow
        } else {
          const wave = (k.x / totalWidth + 0.5) * 0.65 + k.row * 0.07 - t * 0.14
          sampleRgbWave(wave, _color)
          _emissive.copy(_color)
          if (nextFlash > 0.01) {
            _emissive.lerp(_flashWhite, nextFlash * 0.72)
          } else if (isHovered) {
            _emissive.lerp(_flashWhite, 0.45)
          }
          led.color.copy(_emissive)
          led.emissive.copy(_emissive)
          led.emissiveIntensity = (isHovered ? 1.85 : 1.05) + nextFlash * 2.2
        }
      }
    }

    if (enterBeaconRef.current) {
      enterBeaconRef.current.intensity = gateActive
        ? 0.95 + Math.sin(t * 3.1) * 0.32 + (hoveredIdx === enterKey?.index ? 0.5 : 0)
        : 0.25
    }

    if (underglowMatRef.current) {
      sampleRgbWave(t * 0.09, _color)
      underglowMatRef.current.color.copy(_color)
      underglowMatRef.current.emissive.copy(_color)
      underglowMatRef.current.emissiveIntensity = gateActive ? 1.65 : 1.35
    }
    if (rearLedMatRef.current) {
      sampleRgbWave(t * 0.09 + 0.25, _color)
      rearLedMatRef.current.emissive.copy(_color)
    }
  })

  return (
    <group position={KB_POS}>
      <group rotation={[KB_TILT, 0, 0]} position={[0, caseHeight / 2 + 0.008, 0]}>
        {/* Primary anodized CNC dark aluminum chassis */}
        <mesh geometry={resources.caseGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#151519"
            roughness={0.3}
            metalness={0.86}
            roughnessMap={resources.brushedMetal}
          />
        </mesh>

        {/* Diffused acrylic RGB underglow band */}
        <mesh geometry={resources.bezelGeo} position={[0, -0.014, 0]}>
          <meshStandardMaterial
            ref={underglowMatRef}
            color="#d8b26a"
            emissive="#d8b26a"
            emissiveIntensity={1.4}
            roughness={0.22}
            metalness={0.05}
            toneMapped={false}
          />
        </mesh>

        {/* Brushed brass rear accent bar */}
        <mesh position={[0, 0.006, -caseDepth / 2 - 0.003]} castShadow>
          <boxGeometry args={[0.42, 0.022, 0.008]} />
          <meshStandardMaterial color="#c6a86b" roughness={0.22} metalness={0.94} />
        </mesh>

        {/* Subtle rear LED accent bar */}
        <mesh position={[0.48, 0.016, -caseDepth / 2 - 0.003]}>
          <boxGeometry args={[0.18, 0.006, 0.005]} />
          <meshStandardMaterial
            ref={rearLedMatRef}
            color="#66c8ff"
            emissive="#66c8ff"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>

        {/* Recessed switch plate */}
        <mesh
          geometry={resources.plateGeo}
          position={[0, caseHeight / 2 - 0.004, 0]}
          receiveShadow
        >
          <meshStandardMaterial color="#0b0b0e" roughness={0.36} metalness={0.78} />
        </mesh>

        {/* Dedicated warm gold glow pool right around the ENTER key */}
        {enterKey ? (
          <pointLight
            ref={enterBeaconRef}
            position={[enterKey.x, caseHeight / 2 + 0.14, enterKey.z]}
            color="#ffd885"
            intensity={1.0}
            distance={0.95}
            decay={2}
          />
        ) : null}

        {/* USB-C machined collar on rear left edge */}
        <mesh position={[-0.36, 0.005, -caseDepth / 2 - 0.012]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.026, 16]} />
          <meshStandardMaterial color="#b99a5f" roughness={0.25} metalness={0.92} />
        </mesh>

        {/* 68 individual sculpted, clickable 3D mechanical keys with RGB LED wells */}
        {keys.map((k, i) => {
          const cap = resources.capMaterials[i]
          const isEnter = k.code === 'Enter'
          return (
            <group key={k.id}>
              {/* Glowing per-key RGB LED diffuser under each switch */}
              <mesh
                geometry={resources.ledPadGeo}
                position={[k.x, caseHeight / 2 + 0.002, k.z]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[k.units * (isEnter ? 1.08 : 0.96), isEnter ? 1.15 : 1, 1]}
              >
                <meshStandardMaterial
                  ref={(el) => {
                    keyLedRefs.current[i] = el
                  }}
                  color="#d8b26a"
                  emissive="#d8b26a"
                  emissiveIntensity={1.1}
                  roughness={0.3}
                  toneMapped={false}
                />
              </mesh>

              {/* Moving clickable keycap + translucent switch stem group */}
              <group
                ref={(el) => {
                  keyGroupRefs.current[i] = el
                }}
                position={[k.x, caseHeight / 2 + 0.008 + k.height / 2, k.z]}
                rotation={[k.tilt, 0, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation()
                  hoveredIdxRef.current = i
                  document.body.style.cursor = 'pointer'
                }}
                onPointerOut={(e) => {
                  e.stopPropagation()
                  if (hoveredIdxRef.current === i) {
                    hoveredIdxRef.current = -1
                    document.body.style.cursor = ''
                  }
                }}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  triggerPhysicalKey(k)
                }}
                onClick={
                  isEnter && gateActive
                    ? (e) => {
                        e.stopPropagation()
                        onEnterPressed?.()
                      }
                    : undefined
                }
              >
                {/* Translucent mechanical switch stem */}
                <mesh geometry={resources.switchStemGeo} position={[0, -k.height * 0.56, 0]}>
                  <meshStandardMaterial
                    color={isEnter ? '#f0cf86' : '#c6c2b8'}
                    emissive={isEnter ? '#ffd984' : '#9dd5ff'}
                    emissiveIntensity={isEnter ? 0.65 : 0.22}
                    roughness={0.35}
                    transparent
                    opacity={0.82}
                  />
                </mesh>

                {/* Sculpted PBT keycap body */}
                <mesh geometry={cap.geo} material={cap.bodyMat} castShadow receiveShadow />

                {/* Top backlit legend face plane */}
                <mesh
                  position={[0, k.height / 2 + 0.0008, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  material={cap.topMat}
                >
                  <planeGeometry args={[cap.topW, cap.topD]} />
                </mesh>
              </group>
            </group>
          )
        })}
      </group>

      {/* Rubber riser keeping keyboard grounded */}
      <mesh position={[0, 0.012, -caseDepth * 0.34]} castShadow receiveShadow>
        <boxGeometry args={[caseWidth * 0.88, 0.024, 0.08]} />
        <meshStandardMaterial color="#0b0b0c" roughness={0.85} metalness={0.1} />
      </mesh>

      {/* Braided coiled aviator USB-C cable */}
      <mesh geometry={resources.cableGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#23242b" roughness={0.82} metalness={0.08} />
      </mesh>

      {/* Machined gold/steel GX16 aviator connector */}
      <group position={[0.16, 0.016, -0.39]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.13, 18]} />
          <meshStandardMaterial color="#c8c9d0" roughness={0.18} metalness={0.96} />
        </mesh>
        <mesh position={[0, 0.008, 0]}>
          <cylinderGeometry args={[0.0165, 0.0165, 0.032, 18]} />
          <meshStandardMaterial color="#c6a86b" roughness={0.22} metalness={0.94} />
        </mesh>
      </group>
    </group>
  )
}
