import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Detect software WebGL strictly to scale rendering cost (pixel ratio, AA, shadows).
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

// Pre-allocated math helpers (zero per-frame GC allocations).
const _pPos = new THREE.Vector3()
const _pNext = new THREE.Vector3()
const _sPos = new THREE.Vector3()

// Graceful parabolic pigeon flight path: courier man's outstretched hand -> swoop up -> monitor glass -> return to hand.
const HAND_POS = { x: -1.01, y: 0.495, z: 0.155 }

const FLIGHT_OUT = new THREE.CatmullRomCurve3([
  new THREE.Vector3(HAND_POS.x, HAND_POS.y, HAND_POS.z),
  new THREE.Vector3(-0.74, 0.96, 0.42),
  new THREE.Vector3(-0.18, 1.06, 0.56),
  new THREE.Vector3(0.32, 0.48, 0.52),
  new THREE.Vector3(0.42, 0.18, 0.44),
])

const FLIGHT_BACK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.42, 0.18, 0.44),
  new THREE.Vector3(0.18, 0.94, 0.24),
  new THREE.Vector3(-0.44, 1.08, 0.04),
  new THREE.Vector3(-0.88, 0.72, 0.1),
  new THREE.Vector3(HAND_POS.x, HAND_POS.y, HAND_POS.z),
])

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape()
  const hw = w / 2
  const hh = h / 2
  s.moveTo(-hw + r, -hh)
  s.lineTo(hw - r, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + r)
  s.lineTo(hw, hh - r)
  s.quadraticCurveTo(hw, hh, hw - r, hh)
  s.lineTo(-hw + r, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - r)
  s.lineTo(-hw, -hh + r)
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh)
  return s
}

function createWingInnerShape() {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.quadraticCurveTo(0.12, 0.1, 0.34, 0.06)
  s.lineTo(0.36, -0.14)
  s.quadraticCurveTo(0.18, -0.22, 0, -0.14)
  s.closePath()
  return s
}

function createWingOuterShape() {
  const s = new THREE.Shape()
  s.moveTo(0, 0.05)
  s.quadraticCurveTo(0.24, 0.08, 0.48, -0.04)
  // Subtle notched primary flight-feather silhouette
  s.lineTo(0.42, -0.11)
  s.lineTo(0.45, -0.14)
  s.lineTo(0.34, -0.19)
  s.lineTo(0.24, -0.21)
  s.quadraticCurveTo(0.1, -0.22, 0, -0.14)
  s.closePath()
  return s
}

function createFeatherBladeShape(w, l) {
  const s = new THREE.Shape()
  s.moveTo(-w * 0.42, 0)
  s.lineTo(w * 0.42, 0)
  s.quadraticCurveTo(w * 0.56, -l * 0.65, w * 0.25, -l)
  s.quadraticCurveTo(0, -l * 1.06, -w * 0.25, -l)
  s.quadraticCurveTo(-w * 0.56, -l * 0.65, -w * 0.42, 0)
  return s
}

function createWalnutTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#332216'
  ctx.fillRect(0, 0, 512, 512)

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.025) * 18
    const shade = 28 + Math.floor(Math.sin((y + wave) * 0.14) * 10 + Math.random() * 8)
    ctx.fillStyle = `rgb(${shade + 22}, ${shade + 7}, ${shade - 4})`
    ctx.fillRect(0, y, 512, 2)
  }
  for (let i = 0; i < 240; i += 1) {
    ctx.fillStyle = `rgba(18,10,5,${0.08 + Math.random() * 0.1})`
    ctx.fillRect(0, Math.random() * 512, 512, 1 + Math.random() * 2)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

function createPlumageTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#9ba4b2')
  g.addColorStop(0.55, '#7f8999')
  g.addColorStop(1, '#636c7a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  // Overlapping soft feather barb strokes
  for (let row = 0; row < 26; row += 1) {
    for (let col = 0; col < 14; col += 1) {
      const cx = col * 20 + (row % 2 === 0 ? 0 : 10)
      const cy = row * 10
      ctx.strokeStyle = 'rgba(42,48,58,0.16)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(cx, cy, 9, 0.25 * Math.PI, 0.75 * Math.PI)
      ctx.stroke()
    }
  }

  // Authentic twin dark rock-dove wing bars
  ctx.fillStyle = 'rgba(28,32,40,0.68)'
  ctx.fillRect(0, 148, 256, 20)
  ctx.fillRect(0, 182, 256, 16)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124)
  g.addColorStop(0, 'rgba(0,0,0,0.64)')
  g.addColorStop(0.5, 'rgba(0,0,0,0.22)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function drawComputerScreen(canvas, formState, flashAmount = 0) {
  const ctx = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const { name, subject, message, statusType, submitting, completeness } = formState

  // Classic warm-obsidian studio monitor backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#0f131b')
  bg.addColorStop(1, '#090b10')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  // Subtle CRT glass scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.022)'
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)

  const accent =
    statusType === 'success'
      ? '#4ade80'
      : statusType === 'error'
        ? '#fb7185'
        : submitting
          ? '#60a5fa'
          : '#e5c47c'

  // Soft top arrival glow + golden delivery flash ripple
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, 260)
  glow.addColorStop(0, `${accent}${Math.round((0.2 + flashAmount * 0.45) * 255).toString(16).padStart(2, '0')}`)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(216,181,111,0.28)'
  ctx.lineWidth = 2
  ctx.strokeRect(14, 14, w - 28, h - 28)

  // Header bar
  ctx.fillStyle = accent
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'left'
  const header =
    statusType === 'success' || flashAmount > 0.25
      ? 'MAIL DELIVERED'
      : statusType === 'error'
        ? 'SEND FAILED'
        : submitting
          ? 'PIGEON IN FLIGHT'
          : 'INBOX TERMINAL'
  ctx.fillText(header, 32, 48)

  ctx.fillStyle = 'rgba(226,220,206,0.58)'
  ctx.textAlign = 'right'
  ctx.fillText(`${Math.round((statusType === 'success' ? 1 : completeness) * 100)}%`, w - 32, 48)

  ctx.fillStyle = 'rgba(216,181,111,0.2)'
  ctx.fillRect(32, 64, w - 64, 1.5)

  const clip = (str, max) => {
    const clean = (str || '').trim().replace(/\s+/g, ' ')
    if (!clean) return '—'
    return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
  }

  if (statusType === 'success') {
    ctx.strokeStyle = '#4ade80'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(w / 2, 162, 42, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(w / 2 - 18, 162)
    ctx.lineTo(w / 2 - 4, 177)
    ctx.lineTo(w / 2 + 21, 148)
    ctx.stroke()

    ctx.fillStyle = '#f8f5ee'
    ctx.font = '600 28px "Manrope", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Message Delivered!', w / 2, 246)

    ctx.fillStyle = 'rgba(216,192,138,0.85)'
    ctx.font = '500 17px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillText('ismailmethappa@gmail.com', w / 2, 280)
  } else if (statusType === 'error') {
    // Crisp KO emblem when mail fails to send
    ctx.strokeStyle = '#fb7185'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(w / 2, 162, 42, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(w / 2 - 17, 145)
    ctx.lineTo(w / 2 + 17, 179)
    ctx.moveTo(w / 2 + 17, 145)
    ctx.lineTo(w / 2 - 17, 179)
    ctx.stroke()

    ctx.fillStyle = '#fff1f2'
    ctx.font = '600 27px "Manrope", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Pigeon Fainted!', w / 2, 246)

    ctx.fillStyle = 'rgba(251,113,133,0.9)'
    ctx.font = '500 16px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillText('Fix fields or click bird to revive', w / 2, 280)
  } else {
    ctx.textAlign = 'left'
    ctx.fillStyle = 'rgba(216,192,138,0.72)'
    ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillText('FROM', 32, 102)
    ctx.fillStyle = name ? '#f8f5ee' : 'rgba(248,245,238,0.34)'
    ctx.font = '600 21px "Manrope", system-ui, sans-serif'
    ctx.fillText(clip(name, 26), 104, 103)

    ctx.fillStyle = 'rgba(216,192,138,0.72)'
    ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillText('SUBJ', 32, 139)
    ctx.fillStyle = subject ? '#fff4d6' : 'rgba(248,245,238,0.34)'
    ctx.font = '600 19px "Manrope", system-ui, sans-serif'
    ctx.fillText(clip(subject, 28), 104, 140)

    ctx.fillStyle = 'rgba(255,255,255,0.035)'
    ctx.fillRect(32, 168, w - 64, 96)
    ctx.strokeStyle = 'rgba(216,181,111,0.16)'
    ctx.lineWidth = 1
    ctx.strokeRect(32, 168, w - 64, 96)

    const bodyText = (message || '').trim().replace(/\s+/g, ' ')
    ctx.fillStyle = bodyText ? 'rgba(240,234,220,0.88)' : 'rgba(240,234,220,0.34)'
    ctx.font = '500 16px "Manrope", system-ui, sans-serif'
    ctx.fillText(bodyText ? bodyText.slice(0, 38) : 'Pigeon awaits your message…', 46, 204)
    if (bodyText.length > 38) {
      ctx.fillText(clip(bodyText.slice(38), 38), 46, 232)
    } else if (!bodyText) {
      ctx.fillStyle = 'rgba(216,192,138,0.45)'
      ctx.font = '500 14px "Manrope", system-ui, sans-serif'
      ctx.fillText('Click the pigeon to test delivery flight', 46, 234)
    }
  }

  // Progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.09)'
  ctx.fillRect(32, h - 42, w - 64, 8)
  ctx.fillStyle = accent
  ctx.fillRect(32, h - 42, Math.max(8, (w - 64) * (statusType === 'success' ? 1 : completeness)), 8)

  // Diagonal curved CRT reflection band
  const sheen = ctx.createLinearGradient(0, 0, w * 0.72, h * 0.6)
  sheen.addColorStop(0, 'rgba(255,255,255,0.1)')
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.015)')
  sheen.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, w, h)
}

function StudioEnv() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.9
    pmrem.dispose()
    return () => {
      scene.environment = null
      env.texture.dispose()
    }
  }, [gl, scene])
  return null
}

function CarrierPigeonScene({ formState, dragRef, flightTriggerRef }) {
  const dioramaRef = useRef(null)
  const pigeonRef = useRef(null)
  const headGroupRef = useRef(null)
  const leftInnerWingRef = useRef(null)
  const leftOuterWingRef = useRef(null)
  const rightInnerWingRef = useRef(null)
  const rightOuterWingRef = useRef(null)
  const tailRef = useRef(null)
  const legsRef = useRef(null)
  const scrollRef = useRef(null)
  const rippleRef = useRef(null)
  const ledRef = useRef(null)
  const dizzyRef = useRef(null)
  const manBodyRef = useRef(null)
  const manHeadRef = useRef(null)
  const manRightArmRef = useRef(null)
  const manLeftArmRef = useRef(null)

  const flightRef = useRef({
    active: false,
    progress: 0,
    scrollDropped: false,
    scrollFly: 0,
    screenFlash: 0,
    lastRedraw: 0,
    fainted: false,
    faintTime: 0,
    happyHop: 0,
  })
  const prevStatusRef = useRef(formState.statusType)
  const prevTriggerRef = useRef(flightTriggerRef.current)

  const resources = useMemo(() => {
    const walnutTex = createWalnutTexture()
    const plumageTex = createPlumageTexture()
    const shadowTex = createContactShadowTexture()

    const screenCanvas = document.createElement('canvas')
    screenCanvas.width = 512
    screenCanvas.height = 352
    const screenTex = new THREE.CanvasTexture(screenCanvas)
    screenTex.colorSpace = THREE.SRGBColorSpace
    screenTex.anisotropy = 4

    // Pigeon plump chest/torso profile via LatheGeometry (facing +X when built, then rotated cleanly)
    const bodyPoints = [
      new THREE.Vector2(0.0, -0.34),
      new THREE.Vector2(0.06, -0.28),
      new THREE.Vector2(0.115, -0.14),
      new THREE.Vector2(0.145, 0.02),
      new THREE.Vector2(0.135, 0.16),
      new THREE.Vector2(0.09, 0.25),
      new THREE.Vector2(0.055, 0.3),
      new THREE.Vector2(0.0, 0.31),
    ]
    const bodyGeo = new THREE.LatheGeometry(bodyPoints, 24)
    bodyGeo.rotateZ(-Math.PI / 2) // Orient chest along +X, tail toward -X

    // Wing inner & outer beveled feather panels (span along +Z, leading edge along +X, thickness along Y)
    const wingInnerGeo = new THREE.ExtrudeGeometry(createWingInnerShape(), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    })
    wingInnerGeo.rotateX(-Math.PI / 2)
    wingInnerGeo.rotateY(-Math.PI / 2)

    const wingOuterGeo = new THREE.ExtrudeGeometry(createWingOuterShape(), {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
    wingOuterGeo.rotateX(-Math.PI / 2)
    wingOuterGeo.rotateY(-Math.PI / 2)

    const tailFeatherGeo = new THREE.ExtrudeGeometry(createFeatherBladeShape(0.088, 0.36), {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
    tailFeatherGeo.rotateX(-Math.PI / 2)

    // Vintage-modern studio desktop monitor casing
    const monitorGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.88, 1.38, 0.13), {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 14,
    })
    monitorGeo.center()

    const rimShape = createRoundedRectShape(1.94, 1.44, 0.15)
    rimShape.holes.push(createRoundedRectShape(1.82, 1.32, 0.12))
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 14,
    })
    rimGeo.center()

    const deskGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(4.45, 1.78, 0.12), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 10,
    })
    deskGeo.center()
    deskGeo.rotateX(Math.PI / 2)

    return {
      walnutTex,
      plumageTex,
      shadowTex,
      screenCanvas,
      screenTex,
      bodyGeo,
      wingInnerGeo,
      wingOuterGeo,
      tailFeatherGeo,
      monitorGeo,
      rimGeo,
      deskGeo,
    }
  }, [])

  // Dispose all procedural assets cleanly.
  useEffect(() => {
    return () => {
      resources.walnutTex.dispose()
      resources.plumageTex.dispose()
      resources.shadowTex.dispose()
      resources.screenTex.dispose()
      resources.bodyGeo.dispose()
      resources.wingInnerGeo.dispose()
      resources.wingOuterGeo.dispose()
      resources.tailFeatherGeo.dispose()
      resources.monitorGeo.dispose()
      resources.rimGeo.dispose()
      resources.deskGeo.dispose()
    }
  }, [resources])

  // Redraw monitor screen on every form input change, and launch pigeon or faint KO!
  useEffect(() => {
    drawComputerScreen(resources.screenCanvas, formState, flightRef.current.screenFlash)
    resources.screenTex.needsUpdate = true

    const f = flightRef.current
    if (formState.statusType === 'success' && prevStatusRef.current !== 'success') {
      f.fainted = false
      f.faintTime = 0
      f.happyHop = 1
      f.active = true
      f.progress = 0
      f.scrollDropped = false
      f.scrollFly = 0
    } else if (formState.statusType === 'error' && prevStatusRef.current !== 'error') {
      // Comedic dramatic KO tumble onto the walnut desk when mail fails to send!
      f.active = false
      f.progress = 0
      f.scrollFly = 0
      f.fainted = true
      f.faintTime = 0
    } else if (!formState.statusType && prevStatusRef.current === 'error') {
      // Auto-revive gracefully once error clears
      f.fainted = false
      f.faintTime = 0
    }
    prevStatusRef.current = formState.statusType
  }, [formState, resources])

  const startFlight = () => {
    const f = flightRef.current
    // Clicking the fainted bird revives it with a cheerful flight!
    f.fainted = false
    f.faintTime = 0
    f.active = true
    f.progress = 0
    f.scrollDropped = false
    f.scrollFly = 0
  }

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const t = state.clock.elapsedTime
    const drag = dragRef.current
    const f = flightRef.current

    // External replay trigger signal from UI button
    if (flightTriggerRef.current !== prevTriggerRef.current) {
      prevTriggerRef.current = flightTriggerRef.current
      startFlight()
    }

    // Gentle miniature diorama orbit/tilt with silky damping
    if (dioramaRef.current) {
      dioramaRef.current.rotation.y = THREE.MathUtils.damp(
        dioramaRef.current.rotation.y,
        -0.14 + drag.yaw,
        5.5,
        dt,
      )
      dioramaRef.current.rotation.x = THREE.MathUtils.damp(
        dioramaRef.current.rotation.x,
        0.06 + drag.pitch,
        5.5,
        dt,
      )
    }

    // Update flight state
    let flying = f.active
    let bankAngle = 0
    let bodyPitch = 0
    let flapAngle = 0
    let outerLag = 0
    let legTuck = 0
    let tailSpread = 0.24

    if (flying) {
      f.progress += dt / 3.4 // 3.4-second cinematic round trip
      const p = f.progress

      if (p < 0.52) {
        // Outbound carry with energetic pigeon wingbeats
        const u = Math.min(1, p / 0.52)
        const eased = u * u * (3 - 2 * u)
        FLIGHT_OUT.getPointAt(eased, _pPos)
        FLIGHT_OUT.getPointAt(Math.min(1, eased + 0.03), _pNext)
        bankAngle = Math.sin(u * Math.PI) * 0.24
        bodyPitch = -0.18 + Math.sin(u * Math.PI) * 0.14
        const wingCycle = t * 21
        flapAngle = 0.34 + Math.sin(wingCycle) * 0.72
        outerLag = Math.sin(wingCycle - 0.85) * 0.48
        legTuck = 1
        tailSpread = 0.46

        if (pigeonRef.current) {
          pigeonRef.current.position.copy(_pPos)
          pigeonRef.current.rotation.set(
            bankAngle,
            Math.atan2(-(_pNext.z - _pPos.z), _pNext.x - _pPos.x),
            bodyPitch,
          )
        }
      } else if (p < 1.0) {
        // Scroll has been dropped at the monitor! Swoop back home to perch.
        if (!f.scrollDropped) {
          f.scrollDropped = true
          f.scrollFly = 1
          f.screenFlash = 1
        }
        const u = Math.min(1, (p - 0.52) / 0.48)
        const eased = u * u * (3 - 2 * u)
        FLIGHT_BACK.getPointAt(eased, _pPos)
        FLIGHT_BACK.getPointAt(Math.min(1, eased + 0.03), _pNext)
        const landSettle = u > 0.75 ? (u - 0.75) / 0.25 : 0
        bankAngle = -Math.sin(u * Math.PI) * 0.22
        bodyPitch = 0.16 * (1 - landSettle)
        const wingCycle = t * 18.5
        flapAngle = (0.28 + Math.sin(wingCycle) * 0.65) * (1 - landSettle * 0.85)
        outerLag = Math.sin(wingCycle - 0.85) * 0.42 * (1 - landSettle)
        legTuck = 1 - landSettle
        tailSpread = 0.55 - landSettle * 0.31

        if (pigeonRef.current) {
          pigeonRef.current.position.copy(_pPos)
          const flyYaw = Math.atan2(-(_pNext.z - _pPos.z), _pNext.x - _pPos.x)
          const targetYaw = THREE.MathUtils.lerp(flyYaw, 0.14, landSettle)
          pigeonRef.current.rotation.set(
            bankAngle * (1 - landSettle),
            targetYaw,
            bodyPitch * (1 - landSettle),
          )
        }
      } else {
        f.active = false
        f.progress = 0
        flying = false
      }
    }

    const fainted = f.fainted

    // Expressive courier man animations synced with pigeon launch, victory, and KO faint!
    if (manRightArmRef.current && manLeftArmRef.current && manHeadRef.current && manBodyRef.current) {
      const launching = flying && f.progress < 0.22
      const happy = formState.statusType === 'success' && !fainted
      const breathing = Math.sin(t * 2.1) * 0.014

      manBodyRef.current.position.y = THREE.MathUtils.damp(
        manBodyRef.current.position.y,
        breathing + (happy ? Math.abs(Math.sin(t * 4.6)) * 0.035 : 0),
        7,
        dt,
      )
      manBodyRef.current.rotation.z = THREE.MathUtils.damp(
        manBodyRef.current.rotation.z,
        fainted ? -0.14 : launching ? -0.1 : -0.02 - formState.completeness * 0.05,
        6,
        dt,
      )

      // Right arm holds the bird -> sweeps upward to launch -> cheers on success -> drops in dismay on fail
      const targetRightZ = fainted
        ? -0.95
        : launching
          ? 0.62
          : happy
            ? 0.85 + Math.sin(t * 6.5) * 0.12
            : 0.14 + Math.sin(t * 2.1) * 0.03
      manRightArmRef.current.rotation.z = THREE.MathUtils.damp(
        manRightArmRef.current.rotation.z,
        targetRightZ,
        9,
        dt,
      )

      // Left arm rests by satchel -> rises slightly to balance toss / cheer / facepalm shock
      const targetLeftZ = fainted
        ? 0.36
        : happy
          ? 1.85 + Math.sin(t * 6.5 + 1) * 0.12
          : launching
            ? -0.35
            : -0.14
      manLeftArmRef.current.rotation.z = THREE.MathUtils.damp(
        manLeftArmRef.current.rotation.z,
        targetLeftZ,
        7,
        dt,
      )

      // Head tracks the pigeon across to the computer or bows down in dismay if KO'd
      manHeadRef.current.rotation.z = THREE.MathUtils.damp(
        manHeadRef.current.rotation.z,
        fainted ? -0.32 : launching ? 0.14 : 0.04,
        6,
        dt,
      )
      manHeadRef.current.rotation.y = THREE.MathUtils.damp(
        manHeadRef.current.rotation.y,
        flying ? -0.28 : fainted ? -0.45 : Math.sin(t * 0.9) * 0.1,
        5,
        dt,
      )
    }

    // Dramatic cartoon-3D faint/KO flop onto the walnut desk when mail fails!
    if (fainted && pigeonRef.current) {
      f.faintTime += dt
      const k = Math.min(1, f.faintTime / 0.55)
      // Dramatic stumble arc -> upside-down flop belly-up on the walnut desk!
      const hopArc = Math.sin(k * Math.PI) * 0.28 * (1 - k * 0.35)
      pigeonRef.current.position.x = THREE.MathUtils.damp(pigeonRef.current.position.x, -0.78, 7, dt)
      pigeonRef.current.position.y = THREE.MathUtils.damp(
        pigeonRef.current.position.y,
        -0.57 + hopArc,
        9,
        dt,
      )
      pigeonRef.current.position.z = THREE.MathUtils.damp(pigeonRef.current.position.z, 0.42, 7, dt)
      pigeonRef.current.rotation.x = THREE.MathUtils.damp(pigeonRef.current.rotation.x, Math.PI, 8, dt)
      pigeonRef.current.rotation.y = THREE.MathUtils.damp(pigeonRef.current.rotation.y, 0.22, 7, dt)
      pigeonRef.current.rotation.z = THREE.MathUtils.damp(pigeonRef.current.rotation.z, 0.08, 7, dt)
      flapAngle = -0.18
      outerLag = 0.08
      tailSpread = 0.45
    } else if (!flying && pigeonRef.current) {
      // Calm alert perched posture standing on the courier man's outstretched gloved hand!
      const bob = Math.sin(t * 2.1) * 0.014
      const victoryHop =
        formState.statusType === 'success' ? Math.abs(Math.sin(t * 5.2)) * 0.065 : 0
      pigeonRef.current.position.x = THREE.MathUtils.damp(pigeonRef.current.position.x, HAND_POS.x, 7, dt)
      pigeonRef.current.position.y = THREE.MathUtils.damp(
        pigeonRef.current.position.y,
        HAND_POS.y + bob + victoryHop,
        8,
        dt,
      )
      pigeonRef.current.position.z = THREE.MathUtils.damp(pigeonRef.current.position.z, HAND_POS.z, 7, dt)
      const leanReady = formState.completeness * 0.12
      pigeonRef.current.rotation.x = THREE.MathUtils.damp(pigeonRef.current.rotation.x, 0, 7, dt)
      pigeonRef.current.rotation.y = THREE.MathUtils.damp(pigeonRef.current.rotation.y, 0.14, 7, dt)
      pigeonRef.current.rotation.z = THREE.MathUtils.damp(
        pigeonRef.current.rotation.z,
        -0.06 - leanReady + (formState.statusType === 'success' ? Math.sin(t * 5.2) * 0.08 : 0),
        7,
        dt,
      )
      flapAngle =
        formState.statusType === 'success'
          ? 0.26 + Math.abs(Math.sin(t * 9.5)) * 0.24
          : formState.completeness * 0.2 + Math.sin(t * 3.1) * 0.025
      outerLag = -0.06
      tailSpread = 0.22 + formState.completeness * 0.1
    }

    // Subtle real-pigeon head bob (or limp droop sideways when fainted!)
    if (headGroupRef.current) {
      if (fainted) {
        headGroupRef.current.position.x = 0.21
        headGroupRef.current.rotation.y = 0.35
        headGroupRef.current.rotation.z = 0.26
      } else {
        const bobX = flying ? 0.035 : Math.sin(t * 2.8) * 0.016
        headGroupRef.current.position.x = 0.22 + bobX
        headGroupRef.current.rotation.y = flying ? 0 : Math.sin(t * 1.1) * 0.18
        headGroupRef.current.rotation.z = flying ? -0.14 : Math.sin(t * 2.8) * 0.055
      }
    }

    // Two-joint articulated left/right wing flap kinematics
    if (leftInnerWingRef.current && rightInnerWingRef.current) {
      if (fainted) {
        // Splay both wings limp flat across the walnut desk
        leftInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.x,
          0.16,
          8,
          dt,
        )
        leftInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.y,
          -0.28,
          8,
          dt,
        )
        rightInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.x,
          -0.16,
          8,
          dt,
        )
        rightInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.y,
          0.28,
          8,
          dt,
        )
      } else if (flying) {
        leftInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.x,
          -flapAngle,
          14,
          dt,
        )
        leftInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.y,
          -0.12,
          10,
          dt,
        )
        rightInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.x,
          flapAngle,
          14,
          dt,
        )
        rightInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.y,
          0.12,
          10,
          dt,
        )
      } else {
        // Fold wings smoothly backward alongside body flanks toward the tail
        leftInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.x,
          1.12 - flapAngle,
          7,
          dt,
        )
        leftInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          leftInnerWingRef.current.rotation.y,
          -1.26,
          7,
          dt,
        )
        rightInnerWingRef.current.rotation.x = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.x,
          -1.12 + flapAngle,
          7,
          dt,
        )
        rightInnerWingRef.current.rotation.y = THREE.MathUtils.damp(
          rightInnerWingRef.current.rotation.y,
          1.26,
          7,
          dt,
        )
      }
    }
    if (leftOuterWingRef.current && rightOuterWingRef.current) {
      leftOuterWingRef.current.rotation.x = flying ? -outerLag : fainted ? 0.12 : -0.06
      rightOuterWingRef.current.rotation.x = flying ? outerLag : fainted ? -0.12 : 0.06
    }

    // Fan tail pitch & spread
    if (tailRef.current) {
      tailRef.current.rotation.z = THREE.MathUtils.damp(
        tailRef.current.rotation.z,
        flying ? 0.18 : fainted ? -0.08 : 0.34,
        6,
        dt,
      )
      tailRef.current.scale.set(1, 1, 0.8 + tailSpread)
    }

    // Tuck legs in flight, stick stiffly straight up when fainted upside-down!
    if (legsRef.current) {
      legsRef.current.rotation.z = THREE.MathUtils.damp(
        legsRef.current.rotation.z,
        fainted ? 0 : legTuck * 1.15,
        8,
        dt,
      )
    }

    // Orbiting cartoon-3D dizzy stars floating above the fainted bird
    if (dizzyRef.current) {
      dizzyRef.current.visible = fainted
      if (fainted) {
        dizzyRef.current.position.set(-0.68, -0.26 + Math.sin(t * 3.5) * 0.03, 0.42)
        dizzyRef.current.rotation.y = t * 2.8
      }
    }

    // Wax-sealed parchment scroll: tucked under bird in flight -> drops onto desk when KO'd!
    if (scrollRef.current) {
      if (f.scrollFly > 0.001) {
        f.scrollFly = Math.max(0, f.scrollFly - dt * 1.65)
        const sProg = 1 - f.scrollFly
        _sPos.set(
          THREE.MathUtils.lerp(0.42, 0.68, sProg),
          THREE.MathUtils.lerp(0.06, 0.08, sProg) + Math.sin(sProg * Math.PI) * 0.08,
          THREE.MathUtils.lerp(0.44, 0.28, sProg),
        )
        scrollRef.current.visible = true
        scrollRef.current.position.copy(_sPos)
        scrollRef.current.scale.setScalar(1 - sProg * 0.65)
        scrollRef.current.rotation.set(sProg * 1.1, sProg * 1.8, 0.2)
      } else if (flying && !f.scrollDropped && pigeonRef.current) {
        scrollRef.current.visible = true
        scrollRef.current.position.copy(pigeonRef.current.position)
        scrollRef.current.position.y -= 0.16
        scrollRef.current.scale.setScalar(1)
        scrollRef.current.rotation.set(0, pigeonRef.current.rotation.y, 0.12)
      } else if (fainted) {
        // Scroll tumbled onto the walnut desk right next to the fainted bird!
        scrollRef.current.visible = true
        scrollRef.current.position.x = THREE.MathUtils.damp(scrollRef.current.position.x, -0.4, 6, dt)
        scrollRef.current.position.y = THREE.MathUtils.damp(scrollRef.current.position.y, -0.65, 8, dt)
        scrollRef.current.position.z = THREE.MathUtils.damp(scrollRef.current.position.z, 0.6, 6, dt)
        scrollRef.current.scale.setScalar(0.95)
        scrollRef.current.rotation.set(0.04, 0.65, 0)
      } else if (!flying) {
        // Held visibly right at the courier man's outstretched gloved hand beneath the pigeon!
        scrollRef.current.visible = true
        scrollRef.current.position.x = THREE.MathUtils.damp(scrollRef.current.position.x, HAND_POS.x + 0.02, 7, dt)
        scrollRef.current.position.y = THREE.MathUtils.damp(
          scrollRef.current.position.y,
          HAND_POS.y - 0.16 + Math.sin(t * 2.1) * 0.014,
          7,
          dt,
        )
        scrollRef.current.position.z = THREE.MathUtils.damp(scrollRef.current.position.z, HAND_POS.z + 0.07, 7, dt)
        scrollRef.current.scale.setScalar(0.92 + formState.completeness * 0.1)
        scrollRef.current.rotation.set(0, 0.14, 0.08)
      } else {
        scrollRef.current.visible = false
      }
    }

    // Golden arrival ripple ring bursting cleanly on the monitor screen when scroll enters!
    if (f.screenFlash > 0.005) {
      f.screenFlash = Math.max(0, f.screenFlash - dt * 1.15)
      if (t - f.lastRedraw > 0.05) {
        f.lastRedraw = t
        drawComputerScreen(resources.screenCanvas, formState, f.screenFlash)
        resources.screenTex.needsUpdate = true
      }
    }

    if (rippleRef.current) {
      const rActive = f.screenFlash > 0.02
      rippleRef.current.visible = rActive
      if (rActive) {
        const expand = 1 + (1 - f.screenFlash) * 2.8
        rippleRef.current.scale.set(expand, expand, 1)
        rippleRef.current.material.opacity = f.screenFlash * 0.72
      }
    }

    // Computer status LED glow
    if (ledRef.current) {
      const mat = ledRef.current.material
      if (formState.statusType === 'success' || f.screenFlash > 0.1) {
        mat.color.set('#4ade80')
        mat.emissive.set('#22c55e')
        mat.emissiveIntensity = 1.6
      } else if (formState.statusType === 'error') {
        mat.color.set('#fb7185')
        mat.emissive.set('#e11d48')
        mat.emissiveIntensity = 1.5
      } else {
        mat.color.set('#e8c87e')
        mat.emissive.set('#d4a54c')
        mat.emissiveIntensity = 0.8 + formState.completeness * 0.4 + Math.sin(t * 2.2) * 0.18
      }
    }
  })

  return (
    <group ref={dioramaRef} position={[0.12, -0.18, 0]}>
      {/* Grounded radial shadow underneath the walnut desk slab */}
      <mesh position={[0, -0.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.2, 2.9]} />
        <meshBasicMaterial map={resources.shadowTex} transparent depthWrite={false} opacity={0.78} />
      </mesh>

      {/* 1. Rich dark walnut mini desk slab */}
      <mesh geometry={resources.deskGeo} position={[0, -0.78, 0]} receiveShadow castShadow>
        <meshStandardMaterial
          map={resources.walnutTex}
          color="#5c402c"
          roughness={0.58}
          metalness={0.08}
        />
      </mesh>
      {/* Subtle brass edge inlay strip along front lip */}
      <mesh position={[0, -0.78, 0.914]}>
        <boxGeometry args={[4.25, 0.022, 0.012]} />
        <meshStandardMaterial color="#c9a252" metalness={0.92} roughness={0.26} />
      </mesh>

      {/* 2. Stylized 3D Classic Courier Man standing on left side, sending the pigeon to the computer! */}
      <group
        position={[-1.48, -0.71, 0.08]}
        rotation={[0, 0.18, 0]}
        onClick={(event) => {
          event.stopPropagation()
          startFlight()
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        {/* Polished leather shoes seated flush at local y = 0 */}
        {[-0.085, 0.085].map((lz, i) => (
          <group key={i} position={[0, 0, lz]}>
            <mesh position={[0.04, 0.032, 0]} scale={[1.45, 0.72, 0.92]} castShadow>
              <sphereGeometry args={[0.056, 14, 12]} />
              <meshStandardMaterial color="#3b2618" roughness={0.34} metalness={0.14} />
            </mesh>
            {/* Dark charcoal tailored trousers leg */}
            <mesh position={[0, 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.062, 0.052, 0.4, 14]} />
              <meshStandardMaterial color="#252934" roughness={0.8} metalness={0.05} />
            </mesh>
          </group>
        ))}

        {/* Articulated upper body (breathes, leans into toss, cheers on send, drops on dismay) */}
        <group ref={manBodyRef} position={[0, 0, 0]}>
          {/* Classic camel tailored overcoat torso */}
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.165, 0.22, 0.54, 18]} />
            <meshStandardMaterial color="#9e7448" roughness={0.82} metalness={0.04} />
          </mesh>
          {/* Coat belt with brushed-gold buckle */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.194, 0.196, 0.045, 18]} />
            <meshStandardMaterial color="#4a311e" roughness={0.52} />
          </mesh>
          <mesh position={[0.19, 0.56, 0]}>
            <boxGeometry args={[0.025, 0.06, 0.065]} />
            <meshStandardMaterial color="#d8b05c" metalness={0.94} roughness={0.2} />
          </mesh>
          {/* Warm dark-teal courier scarf wrapped at collar */}
          <mesh position={[0, 0.91, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.105, 0.036, 12, 20]} />
            <meshStandardMaterial color="#23484c" roughness={0.86} />
          </mesh>
          {/* Messenger satchel hanging neatly against left hip */}
          <mesh position={[-0.02, 0.5, -0.22]} rotation={[0.08, 0, 0.08]} castShadow>
            <boxGeometry args={[0.18, 0.19, 0.08]} />
            <meshStandardMaterial color="#4f331d" roughness={0.58} metalness={0.08} />
          </mesh>
          <mesh position={[0.0, 0.54, -0.264]}>
            <boxGeometry args={[0.04, 0.04, 0.015]} />
            <meshStandardMaterial color="#d4ab58" metalness={0.92} roughness={0.22} />
          </mesh>

          {/* Expressive sculpted head */}
          <group ref={manHeadRef} position={[0, 1.07, 0]}>
            {/* Neck */}
            <mesh position={[0, -0.09, 0]}>
              <cylinderGeometry args={[0.056, 0.064, 0.1, 14]} />
              <meshStandardMaterial color="#cfa07e" roughness={0.68} />
            </mesh>
            {/* Head */}
            <mesh scale={[0.96, 1.06, 0.92]} castShadow>
              <sphereGeometry args={[0.125, 22, 18]} />
              <meshStandardMaterial color="#d9aa87" roughness={0.64} />
            </mesh>
            {/* Nose */}
            <mesh position={[0.118, -0.006, 0]} scale={[1.1, 0.75, 0.7]}>
              <sphereGeometry args={[0.022, 10, 10]} />
              <meshStandardMaterial color="#cc9975" roughness={0.68} />
            </mesh>
            {/* Dark glossy eyes */}
            {[-0.045, 0.045].map((ez, i) => (
              <mesh key={i} position={[0.104, 0.026, ez]}>
                <sphereGeometry args={[0.014, 10, 10]} />
                <meshStandardMaterial color="#181b22" roughness={0.2} />
              </mesh>
            ))}
            {/* Sculpted short dark-brown hair cap */}
            <mesh position={[-0.018, 0.055, 0]} scale={[1.02, 0.8, 0.98]} castShadow>
              <sphereGeometry args={[0.124, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color="#2a211b" roughness={0.85} />
            </mesh>
            {/* Classic vintage tweed flat cap visor for unmistakable courier character */}
            <mesh position={[0.05, 0.088, 0]} rotation={[0, 0, -0.18]} castShadow>
              <cylinderGeometry args={[0.115, 0.135, 0.036, 18]} />
              <meshStandardMaterial color="#3c3228" roughness={0.88} />
            </mesh>
            <mesh position={[0.14, 0.072, 0]} rotation={[0, 0, -0.2]} scale={[1.15, 0.28, 0.88]}>
              <sphereGeometry args={[0.068, 14, 10]} />
              <meshStandardMaterial color="#2d251e" roughness={0.85} />
            </mesh>
          </group>

          {/* Left articulated arm (rests beside satchel, lifts up to cheer on delivery!) */}
          <group ref={manLeftArmRef} position={[0, 0.85, -0.19]} rotation={[0.18, 0, -0.14]}>
            <mesh position={[0.04, -0.18, 0]} rotation={[0, 0, 0.12]} castShadow>
              <cylinderGeometry args={[0.052, 0.044, 0.36, 14]} />
              <meshStandardMaterial color="#8f673e" roughness={0.82} />
            </mesh>
            <mesh position={[0.07, -0.36, 0]}>
              <sphereGeometry args={[0.044, 12, 12]} />
              <meshStandardMaterial color="#3b2618" roughness={0.46} />
            </mesh>
          </group>

          {/* Right articulated arm extending forward holding the pigeon in its leather-gloved palm! */}
          <group ref={manRightArmRef} position={[0.04, 0.85, 0.16]} rotation={[0, 0, 0.14]}>
            {/* Upper arm + raised forearm */}
            <mesh position={[0.2, 0.02, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow>
              <cylinderGeometry args={[0.054, 0.044, 0.44, 14]} />
              <meshStandardMaterial color="#9e7448" roughness={0.82} />
            </mesh>
            {/* Open gloved palm supporting the pigeon */}
            <mesh position={[0.42, 0.05, 0]} scale={[1.25, 0.55, 1.05]} castShadow>
              <sphereGeometry args={[0.054, 14, 12]} />
              <meshStandardMaterial color="#3b2618" roughness={0.44} metalness={0.12} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 3. Classic Studio Desktop Computer on right side */}
      <group position={[0.72, -0.71, -0.02]} rotation={[0, -0.22, 0]}>
        {/* Weighted anodized base plate */}
        <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.46, 0.05, 32]} />
          <meshStandardMaterial color="#1d212b" metalness={0.82} roughness={0.34} />
        </mesh>
        {/* Neck stem */}
        <mesh position={[0, 0.24, -0.06]} castShadow>
          <boxGeometry args={[0.24, 0.42, 0.14]} />
          <meshStandardMaterial color="#171b24" metalness={0.82} roughness={0.38} />
        </mesh>

        {/* Monitor housing */}
        <group position={[0, 0.88, 0]}>
          <mesh geometry={resources.monitorGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#222632"
              metalness={0.78}
              roughness={0.34}
              clearcoat={0.22}
              clearcoatRoughness={0.34}
            />
          </mesh>
          {/* Brushed champagne-gold bezel rim */}
          <mesh geometry={resources.rimGeo} position={[0, 0, 0.24]}>
            <meshPhysicalMaterial color="#cca558" metalness={0.95} roughness={0.2} />
          </mesh>
          {/* Live OLED/CRT display screen */}
          <mesh position={[0, 0.02, 0.262]}>
            <planeGeometry args={[1.66, 1.14]} />
            <meshBasicMaterial map={resources.screenTex} toneMapped={false} />
          </mesh>
          {/* Glass screen sheen layer */}
          <mesh position={[0, 0.02, 0.272]}>
            <planeGeometry args={[1.7, 1.18]} />
            <meshPhysicalMaterial
              color="#ffffff"
              transparent
              opacity={0.07}
              roughness={0.05}
              metalness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.06}
              depthWrite={false}
            />
          </mesh>
          {/* Delivery ripple burst ring on monitor glass */}
          <mesh ref={rippleRef} position={[0, 0.02, 0.29]} visible={false}>
            <ringGeometry args={[0.16, 0.21, 32]} />
            <meshBasicMaterial color="#f5d484" transparent opacity={0} side={THREE.DoubleSide} />
          </mesh>
          {/* Indicator LED under bezel */}
          <mesh ref={ledRef} position={[0.68, -0.62, 0.26]}>
            <boxGeometry args={[0.14, 0.022, 0.024]} />
            <meshStandardMaterial color="#e8c87e" emissive="#d4a54c" emissiveIntensity={0.9} />
          </mesh>
        </group>

        {/* Compact miniature mechanical keyboard deck seated on desk in front of monitor */}
        <group position={[0, 0.04, 0.54]} rotation={[0.08, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.055, 0.38]} />
            <meshStandardMaterial color="#181c24" metalness={0.78} roughness={0.36} />
          </mesh>
          {[-0.45, -0.22, 0, 0.22, 0.45].map((kx, i) => (
            <mesh key={i} position={[kx, 0.036, 0]} castShadow>
              <boxGeometry args={[0.18, 0.024, 0.22]} />
              <meshStandardMaterial
                color={i === 4 ? '#c9a252' : '#2f3441'}
                roughness={i === 4 ? 0.28 : 0.52}
                metalness={i === 4 ? 0.72 : 0.16}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* 4. Wax-sealed parchment scroll (carried by pigeon -> flies into computer glass!) */}
      <group ref={scrollRef} position={[HAND_POS.x + 0.02, HAND_POS.y - 0.16, HAND_POS.z + 0.07]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.28, 18]} />
          <meshStandardMaterial color="#f2e6c9" roughness={0.78} metalness={0.04} />
        </mesh>
        {/* Crimson silk ribbon band */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.052, 0.052, 0.046, 18]} />
          <meshStandardMaterial color="#9e1b24" roughness={0.5} metalness={0.12} />
        </mesh>
        {/* Embossed brushed-gold wax seal */}
        <mesh position={[0, 0.052, 0.01]} castShadow>
          <cylinderGeometry args={[0.034, 0.038, 0.016, 18]} />
          <meshPhysicalMaterial
            color="#e0b862"
            metalness={0.94}
            roughness={0.2}
            clearcoat={0.5}
          />
        </mesh>
      </group>

      {/* 5. Articulated Realistic 3D Carrier Pigeon (clickable to launch delivery flight!) */}
      <group
        ref={pigeonRef}
        position={[HAND_POS.x, HAND_POS.y, HAND_POS.z]}
        rotation={[0, 0.14, -0.06]}
        onClick={(event) => {
          event.stopPropagation()
          startFlight()
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        {/* Sculpted teardrop breast & torso */}
        <mesh geometry={resources.bodyGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={resources.plumageTex}
            color="#98a2b2"
            roughness={0.68}
            metalness={0.08}
          />
        </mesh>

        {/* Soft creamy-slate belly highlight */}
        <mesh position={[0.04, -0.06, 0]} scale={[1.1, 0.72, 0.85]}>
          <sphereGeometry args={[0.125, 18, 16]} />
          <meshStandardMaterial color="#b4bcc8" roughness={0.78} metalness={0.02} />
        </mesh>

        {/* Iridescent emerald-violet pigeon neck collar! */}
        <mesh position={[0.16, 0.08, 0]} rotation={[0, 0, -0.58]} castShadow>
          <cylinderGeometry args={[0.072, 0.105, 0.16, 20]} />
          <meshPhysicalMaterial
            color="#3f5d5c"
            roughness={0.34}
            metalness={0.32}
            iridescence={0.95}
            iridescenceIOR={1.42}
            sheen={0.6}
            sheenColor="#9d6bff"
          />
        </mesh>

        {/* Head, obsidian eyes, fleshy cere & tapered beak */}
        <group ref={headGroupRef} position={[0.22, 0.16, 0]}>
          <mesh scale={[1.08, 0.96, 0.86]} castShadow>
            <sphereGeometry args={[0.082, 20, 18]} />
            <meshStandardMaterial color="#677080" roughness={0.62} metalness={0.08} />
          </mesh>
          {/* Left & right glossy bead eyes + amber iris rings */}
          {[-0.064, 0.064].map((ez, i) => (
            <group key={i} position={[0.042, 0.018, ez]}>
              <mesh>
                <sphereGeometry args={[0.019, 12, 12]} />
                <meshStandardMaterial color="#d47a22" roughness={0.28} metalness={0.1} />
              </mesh>
              <mesh position={[0.008, 0, ez > 0 ? 0.006 : -0.006]}>
                <sphereGeometry args={[0.013, 10, 10]} />
                <meshStandardMaterial color="#0b0d12" roughness={0.06} metalness={0.2} />
              </mesh>
            </group>
          ))}
          {/* White cere bump */}
          <mesh position={[0.08, 0.012, 0]} scale={[0.7, 0.65, 1.05]}>
            <sphereGeometry args={[0.022, 12, 10]} />
            <meshStandardMaterial color="#e6dfd2" roughness={0.75} />
          </mesh>
          {/* Tapered dark slate beak */}
          <mesh position={[0.125, -0.002, 0]} rotation={[0, 0, -Math.PI / 2 - 0.14]} castShadow>
            <coneGeometry args={[0.022, 0.1, 14]} />
            <meshStandardMaterial color="#2a2d34" roughness={0.42} metalness={0.22} />
          </mesh>
        </group>

        {/* Left articulated 2-joint wing (span along +Z, wrist joint at z = 0.33) */}
        <group ref={leftInnerWingRef} position={[0.06, 0.06, 0.11]}>
          <mesh geometry={resources.wingInnerGeo} castShadow>
            <meshStandardMaterial
              map={resources.plumageTex}
              color="#8d96a6"
              roughness={0.62}
              metalness={0.08}
            />
          </mesh>
          <group ref={leftOuterWingRef} position={[0.0, 0.005, 0.33]}>
            <mesh geometry={resources.wingOuterGeo} castShadow>
              <meshStandardMaterial color="#454c58" roughness={0.58} metalness={0.1} />
            </mesh>
          </group>
        </group>

        {/* Right articulated 2-joint wing (mirrored cleanly along -Z) */}
        <group ref={rightInnerWingRef} position={[0.06, 0.06, -0.11]} scale={[1, 1, -1]}>
          <mesh geometry={resources.wingInnerGeo} castShadow>
            <meshStandardMaterial
              map={resources.plumageTex}
              color="#8d96a6"
              roughness={0.62}
              metalness={0.08}
            />
          </mesh>
          <group ref={rightOuterWingRef} position={[0.0, 0.005, 0.33]}>
            <mesh geometry={resources.wingOuterGeo} castShadow>
              <meshStandardMaterial color="#454c58" roughness={0.58} metalness={0.1} />
            </mesh>
          </group>
        </group>

        {/* 5-feather fan tail with dark rock-dove terminal band */}
        <group ref={tailRef} position={[-0.28, -0.02, 0]} rotation={[0, 0, 0.34]}>
          {[-0.32, -0.16, 0, 0.16, 0.32].map((ang, i) => (
            <group key={i} rotation={[0, -Math.PI / 2 + ang, 0]}>
              <mesh geometry={resources.tailFeatherGeo} castShadow>
                <meshStandardMaterial
                  color={i === 2 ? '#3b414c' : '#58606e'}
                  roughness={0.64}
                  metalness={0.06}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Articulated coral-pink legs & tiny brass carrier band */}
        <group ref={legsRef} position={[-0.02, -0.12, 0]}>
          {[-0.048, 0.048].map((lz, i) => (
            <group key={i} position={[0, 0, lz]}>
              <mesh position={[0, -0.045, 0]} rotation={[0, 0, -0.14]} castShadow>
                <cylinderGeometry args={[0.012, 0.01, 0.1, 10]} />
                <meshStandardMaterial color="#c96b6b" roughness={0.55} />
              </mesh>
              {/* Classic brass homing band on right leg */}
              {i === 0 ? (
                <mesh position={[0, -0.052, 0]}>
                  <cylinderGeometry args={[0.0155, 0.0155, 0.024, 12]} />
                  <meshStandardMaterial color="#e0b862" metalness={0.94} roughness={0.22} />
                </mesh>
              ) : null}
              <mesh position={[0.02, -0.098, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.008, 0.007, 0.052, 8]} />
                <meshStandardMaterial color="#b95a5a" roughness={0.58} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* 6. Cartoon-3D spinning golden dizzy stars orbiting above the fainted pigeon */}
      <group ref={dizzyRef} visible={false} position={[-0.92, -0.26, 0.36]}>
        {[0, 1, 2].map((idx) => {
          const ang = (idx * Math.PI * 2) / 3
          return (
            <mesh
              key={idx}
              position={[Math.cos(ang) * 0.24, Math.sin(ang * 2) * 0.03, Math.sin(ang) * 0.24]}
              rotation={[0.4, ang, 0.6]}
              scale={[1, 0.42, 1]}
            >
              <octahedronGeometry args={[0.056, 0]} />
              <meshStandardMaterial
                color="#ffe082"
                emissive="#f59e0b"
                emissiveIntensity={1.25}
                roughness={0.22}
                metalness={0.5}
              />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

export default function ContactDevice3D({ formState, flightTrigger = 0 }) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), [])
  const [contextLost, setContextLost] = useState(false)
  const [inView, setInView] = useState(false)
  const containerRef = useRef(null)
  const dragRef = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 })
  const flightTriggerRef = useRef(flightTrigger)
  flightTriggerRef.current = flightTrigger

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const handlePointerDown = (e) => {
    if (e.pointerType === 'touch') return
    dragRef.current.active = true
    dragRef.current.x = e.clientX
    dragRef.current.y = e.clientY
  }

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return
    const d = dragRef.current
    if (d.active) {
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      d.x = e.clientX
      d.y = e.clientY
      d.yaw = THREE.MathUtils.clamp(d.yaw + dx * 0.007, -0.58, 0.58)
      d.pitch = THREE.MathUtils.clamp(d.pitch + dy * 0.004, -0.26, 0.34)
    } else {
      const rect = e.currentTarget.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      d.yaw = nx * 0.24
      d.pitch = ny * 0.14
    }
  }

  const handlePointerUp = () => {
    dragRef.current.active = false
  }

  const handlePointerLeave = () => {
    dragRef.current.active = false
    dragRef.current.yaw = 0
    dragRef.current.pitch = 0
  }

  if (contextLost) return null

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full cursor-grab select-none touch-pan-y active:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D carrier pigeon delivering your message scroll to a desktop computer"
    >
      <Canvas
        frameloop={inView ? 'always' : 'demand'}
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ position: [-0.1, 0.68, 5.45], fov: 36, near: 0.1, far: 30 }}
        gl={{
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.16,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            setContextLost(true)
          })
        }}
      >
        <StudioEnv />
        <hemisphereLight args={['#cadbf5', '#362614', 0.68]} />
        <directionalLight
          position={[3.4, 4.6, 4.2]}
          intensity={2.4}
          color="#fff1d6"
          castShadow={!isSoftwareGl}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />
        <directionalLight position={[-3.8, 2.2, 2.0]} intensity={1.05} color="#8bbdf5" />
        <pointLight position={[-1.2, 1.4, -1.6]} intensity={2.0} distance={8} color="#f5cf86" />

        <CarrierPigeonScene
          formState={formState}
          dragRef={dragRef}
          flightTriggerRef={flightTriggerRef}
        />
      </Canvas>
    </div>
  )
}
