import * as THREE from 'three'
import { PYTHON_CODE_LINES } from './layout'

function configureColorTexture(canvas, maxAnisotropy = 4, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = maxAnisotropy
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.needsUpdate = true
  return tex
}

function configureDataTexture(canvas, maxAnisotropy = 4, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = maxAnisotropy
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.needsUpdate = true
  return tex
}

// Seeded pseudo-random helper so procedural textures look identical across renders.
function makeRng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function createWalnutDeskTextures(maxAnisotropy = 4) {
  const w = 1024
  const h = 512
  const rng = makeRng(4207)

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = w
  colorCanvas.height = h
  const c = colorCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = w
  roughCanvas.height = h
  const r = roughCanvas.getContext('2d')

  // Deep smoked walnut base — premium dark architectural desk.
  const baseGrad = c.createLinearGradient(0, 0, 0, h)
  baseGrad.addColorStop(0, '#201914')
  baseGrad.addColorStop(0.5, '#292018')
  baseGrad.addColorStop(1, '#1d1611')
  c.fillStyle = baseGrad
  c.fillRect(0, 0, w, h)

  r.fillStyle = '#9a9a9a'
  r.fillRect(0, 0, w, h)

  // Subtle plank divisions and woodgrain fibers.
  const planks = 5
  const plankH = h / planks
  for (let p = 0; p < planks; p += 1) {
    const py = p * plankH
    const shade = (rng() - 0.5) * 14
    c.fillStyle = `rgba(${38 + shade}, ${28 + shade * 0.7}, ${20 + shade * 0.5}, 0.28)`
    c.fillRect(0, py, w, plankH)

    for (let i = 0; i < 65; i += 1) {
      const gy = py + rng() * plankH
      const alpha = 0.04 + rng() * 0.09
      const light = rng() > 0.45
      c.strokeStyle = light
        ? `rgba(88, 66, 44, ${alpha})`
        : `rgba(12, 9, 7, ${alpha * 1.35})`
      c.lineWidth = 0.8 + rng() * 2.2
      c.beginPath()
      const amp = 1.5 + rng() * 4.5
      const freq = 0.004 + rng() * 0.008
      const phase = rng() * Math.PI * 2
      for (let x = 0; x <= w; x += 24) {
        const y = gy + Math.sin(x * freq + phase) * amp
        if (x === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.stroke()

      // Roughness variation follows grain direction.
      const rVal = light ? 128 : 168
      r.strokeStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.18)`
      r.lineWidth = 1.5
      r.beginPath()
      r.moveTo(0, gy)
      r.lineTo(w, gy + (rng() - 0.5) * 4)
      r.stroke()
    }

    // Crisp hairline plank seam.
    c.fillStyle = 'rgba(8, 6, 5, 0.55)'
    c.fillRect(0, py, w, 1.5)
  }

  return {
    map: configureColorTexture(colorCanvas, maxAnisotropy, 1, 1),
    roughnessMap: configureDataTexture(roughCanvas, maxAnisotropy, 1, 1),
  }
}

export function createDeskMatTextures(maxAnisotropy = 4) {
  const w = 1024
  const h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#141315'
  ctx.fillRect(0, 0, w, h)

  // Fine woven fabric micro-grid.
  ctx.fillStyle = 'rgba(255,255,255,0.028)'
  for (let y = 0; y < h; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < w; x += 4) {
      ctx.fillRect(x, y, 2, 1)
    }
  }

  // Soft brushed vignette.
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, w * 0.55)
  vig.addColorStop(0, 'rgba(60, 56, 52, 0.14)')
  vig.addColorStop(1, 'rgba(5, 5, 7, 0.42)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, w, h)

  // Subtle stitched gold-tinted border inset.
  const pad = 12
  ctx.strokeStyle = 'rgba(198, 168, 107, 0.32)'
  ctx.lineWidth = 2.5
  ctx.setLineDash([7, 5])
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2)
  ctx.setLineDash([])

  return {
    map: configureColorTexture(canvas, maxAnisotropy, 1, 1),
  }
}

export function createBrushedMetalTexture(maxAnisotropy = 4) {
  const size = 256
  const rng = makeRng(91)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#a0a0a4'
  ctx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 1) {
    const delta = Math.floor((rng() - 0.5) * 44)
    const v = Math.max(90, Math.min(200, 150 + delta))
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, y, size, 1)
  }

  return configureDataTexture(canvas, maxAnisotropy, 2, 2)
}

export function createKeycapLegendTexture(legend, variant = 'alpha', maxAnisotropy = 4) {
  const size = 192
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Matte PBT cap surface gradient with gentle concave dish illusion.
  let base = '#18181c'
  let topTint = '#222229'
  let legendColor = '#f4ebd5'

  if (variant === 'mod') {
    base = '#121216'
    topTint = '#1a1a20'
    legendColor = '#c7bfa8'
  } else if (variant === 'accent') {
    const isEnter = legend === 'ENTER'
    base = isEnter ? '#7a5822' : '#2f2416'
    topTint = isEnter ? '#b68a3d' : '#4b391f'
    legendColor = isEnter ? '#fff8e6' : '#f7e6c0'
  } else if (variant === 'space') {
    base = '#17161a'
    topTint = '#201f25'
    legendColor = '#c6a86b'
  }

  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)

  const dish = ctx.createRadialGradient(size * 0.5, size * 0.44, 14, size * 0.5, size * 0.5, size * 0.62)
  dish.addColorStop(0, base)
  dish.addColorStop(0.75, topTint)
  dish.addColorStop(1, 'rgba(255,255,255,0.08)')
  ctx.fillStyle = dish
  ctx.fillRect(0, 0, size, size)

  if (legend === 'ENTER') {
    // Crisp high-contrast hairline border around Enter key top face.
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.72)'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, size - 20, size - 20)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(255, 224, 145, 0.95)'
    ctx.shadowBlur = 14
    ctx.fillStyle = legendColor
    ctx.font = '700 32px "Manrope", "Segoe UI", system-ui, sans-serif'
    ctx.fillText('ENTER', size / 2, size / 2 - 14)
    ctx.font = '700 44px "Segoe UI Symbol", "Manrope", sans-serif'
    ctx.fillText('↵', size / 2, size / 2 + 28)
  } else if (variant === 'space') {
    // Sleek minimal machined gold bar accent across spacebar.
    ctx.fillStyle = 'rgba(216, 192, 138, 0.85)'
    ctx.fillRect(size * 0.34, size * 0.48, size * 0.32, 8)
  } else if (legend) {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const isLong = legend.length > 2
    const fontSize = isLong ? 30 : legend.length === 2 ? 40 : 62
    ctx.font = `600 ${fontSize}px "Manrope", "Segoe UI", system-ui, sans-serif`

    // Crisp backlit legend glow halo
    ctx.shadowColor = variant === 'accent' ? 'rgba(216,192,138,0.85)' : 'rgba(130,210,255,0.45)'
    ctx.shadowBlur = 10
    ctx.fillStyle = legendColor
    ctx.fillText(legend, size / 2, size / 2 + 2)
  }

  return configureColorTexture(canvas, maxAnisotropy, 1, 1)
}

function drawHighlightedLine(ctx, line, x, y, maxChars) {
  const clipped = line.slice(0, maxChars)
  if (!clipped) return { endX: x }

  if (clipped.trimStart().startsWith('#')) {
    ctx.fillStyle = '#6e7681'
    ctx.fillText(clipped, x, y)
    return { endX: x + ctx.measureText(clipped).width }
  }

  // Simple token-by-token coloring for crisp Python syntax highlighting.
  const tokenRegex = /(".*?"|\b(?:from|import|class|def|return|as)\b|\b(?:self|request|idea|str|dict|APIView|Response|DeveloperProfile|PortfolioView)\b|\b(?:build|design_rest_api|craft_interface|get)\b)/g
  let lastIndex = 0
  let curX = x
  let match = tokenRegex.exec(clipped)

  while (match !== null) {
    if (match.index > lastIndex) {
      const plain = clipped.slice(lastIndex, match.index)
      ctx.fillStyle = '#e6edf3'
      ctx.fillText(plain, curX, y)
      curX += ctx.measureText(plain).width
    }

    const tok = match[0]
    if (tok.startsWith('"')) ctx.fillStyle = '#e8c47a'
    else if (/^(from|import|class|def|return|as)$/.test(tok)) ctx.fillStyle = '#f28b75'
    else if (/^(build|design_rest_api|craft_interface|get)$/.test(tok)) ctx.fillStyle = '#9ce5b8'
    else ctx.fillStyle = '#7cd1f9'

    ctx.fillText(tok, curX, y)
    curX += ctx.measureText(tok).width
    lastIndex = match.index + tok.length
    match = tokenRegex.exec(clipped)
  }

  if (lastIndex < clipped.length) {
    const rest = clipped.slice(lastIndex)
    ctx.fillStyle = '#e6edf3'
    ctx.fillText(rest, curX, y)
    curX += ctx.measureText(rest).width
  }

  return { endX: curX }
}

export function createCodeScreenController(maxAnisotropy = 4) {
  const width = 1024
  const height = 576
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  texture.needsUpdate = true

  let lastDrawnChars = -1
  let lastPowerBucket = -1
  let lastCursorState = -1

  function render(charCount, power, elapsed) {
    const clampedPower = Math.max(0, Math.min(1, power))
    const powerBucket = Math.round(clampedPower * 60)
    const cursorOn = Math.floor(elapsed * 2.2) % 2 === 0 ? 1 : 0

    if (
      charCount === lastDrawnChars &&
      powerBucket === lastPowerBucket &&
      cursorOn === lastCursorState
    ) {
      return
    }

    lastDrawnChars = charCount
    lastPowerBucket = powerBucket
    lastCursorState = cursorOn

    // Off state base.
    ctx.fillStyle = '#050608'
    ctx.fillRect(0, 0, width, height)

    if (clampedPower <= 0.005) {
      // Subtle standby ambient reflection on dark glass panel.
      const standby = ctx.createLinearGradient(0, 0, width, height)
      standby.addColorStop(0, 'rgba(255,255,255,0.03)')
      standby.addColorStop(0.5, 'rgba(18,22,30,0.04)')
      standby.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = standby
      ctx.fillRect(0, 0, width, height)
      texture.needsUpdate = true
      return
    }

    // Power-on horizontal beam flash phase (0.0 -> 0.25).
    if (clampedPower < 0.3) {
      const t = clampedPower / 0.3
      const bandH = 3 + t * height * 0.26
      const cy = height / 2
      const grad = ctx.createLinearGradient(0, cy - bandH, 0, cy + bandH)
      grad.addColorStop(0, 'rgba(130, 195, 255, 0)')
      grad.addColorStop(0.5, `rgba(210, 232, 255, ${0.95 - t * 0.35})`)
      grad.addColorStop(1, 'rgba(130, 195, 255, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, cy - bandH, width, bandH * 2)

      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - t) * 0.9})`
      ctx.fillRect(0, cy - 1.5, width, 3)
      texture.needsUpdate = true
      return
    }

    const uiAlpha = Math.min(1, (clampedPower - 0.22) / 0.6)
    ctx.save()
    ctx.globalAlpha = uiAlpha

    // Editor background.
    ctx.fillStyle = '#0d1016'
    ctx.fillRect(0, 0, width, height)

    // Subtle top window bar + macOS-inspired neutral dots.
    ctx.fillStyle = '#141821'
    ctx.fillRect(0, 0, width, 40)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.fillRect(0, 40, width, 1)

    const dots = ['#e06c75', '#d8b46e', '#76c893']
    dots.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(24 + i * 20, 20, 5.5, 0, Math.PI * 2)
      ctx.fill()
    })

    // Active file tab.
    ctx.fillStyle = '#0d1016'
    ctx.fillRect(108, 7, 178, 34)
    ctx.fillStyle = '#c6a86b'
    ctx.fillRect(108, 7, 178, 2)
    ctx.font = '600 14px "Manrope", "Segoe UI", sans-serif'
    ctx.fillStyle = '#f4ebd5'
    ctx.fillText('portfolio.py', 132, 29)

    ctx.font = '500 13px "Manrope", "Segoe UI", sans-serif'
    ctx.fillStyle = '#6c7686'
    ctx.fillText('views.py', 316, 29)
    ctx.fillText('models.py', 406, 29)

    // Subtle left file-explorer sidebar.
    ctx.fillStyle = '#10141d'
    ctx.fillRect(0, 41, 158, height - 67)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    ctx.fillRect(158, 41, 1, height - 67)

    ctx.font = '600 11px "Manrope", sans-serif'
    ctx.fillStyle = '#5e6878'
    ctx.fillText('PROJECT', 18, 70)
    const tree = [
      ['backend/', '#8f9aa8', 0],
      ['api/', '#8f9aa8', 12],
      ['portfolio.py', '#e8d8b5', 24],
      ['views.py', '#7b8594', 24],
      ['models.py', '#7b8594', 24],
      ['frontend/', '#8f9aa8', 0],
      ['src/', '#8f9aa8', 12],
      ['Hero.jsx', '#7cd1f9', 24],
    ]
    ctx.font = '500 13px "JetBrains Mono", "Consolas", monospace'
    tree.forEach(([label, col, indent], idx) => {
      const ty = 102 + idx * 28
      if (label === 'portfolio.py') {
        ctx.fillStyle = 'rgba(198, 168, 107, 0.14)'
        ctx.fillRect(6, ty - 17, 146, 24)
      }
      ctx.fillStyle = col
      ctx.fillText(label, 18 + indent, ty)
    })

    // Code gutter & editor area.
    const editorX = 176
    const codeX = 224
    const startY = 82
    const lineH = 25.5
    ctx.font = '500 15.5px "JetBrains Mono", "Fira Code", "Consolas", monospace'

    let remaining = charCount
    let cursorX = codeX
    let cursorY = startY
    let activeLineIdx = 0

    for (let i = 0; i < PYTHON_CODE_LINES.length; i += 1) {
      const line = PYTHON_CODE_LINES[i]
      const y = startY + i * lineH
      const showChars = Math.max(0, Math.min(line.length, remaining))
      const isActiveLine = remaining >= 0 && remaining <= line.length

      if (isActiveLine) {
        activeLineIdx = i
        ctx.fillStyle = 'rgba(198, 168, 107, 0.08)'
        ctx.fillRect(editorX - 17, y - 18, width - editorX + 17, lineH)
      }

      // Line number.
      ctx.fillStyle = isActiveLine ? '#c6a86b' : '#4a5363'
      const numStr = String(i + 1).padStart(2, ' ')
      ctx.fillText(numStr, editorX, y)

      if (showChars > 0) {
        const { endX } = drawHighlightedLine(ctx, line, codeX, y, showChars)
        if (isActiveLine) {
          cursorX = endX + 2
          cursorY = y
        }
      } else if (isActiveLine) {
        cursorX = codeX
        cursorY = y
      }

      remaining -= line.length + 1
      if (remaining < 0) break
    }

    // Glowing blinking caret.
    if (cursorOn) {
      ctx.fillStyle = '#e8d8b5'
      ctx.fillRect(cursorX, cursorY - 15, 2.5, 19)
    }

    // Subtle minimap bars on far right for genuine IDE depth.
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    ctx.fillRect(width - 72, 41, 72, height - 67)
    for (let m = 0; m < 14; m += 1) {
      const mw = 18 + ((m * 17) % 36)
      ctx.fillStyle = m === activeLineIdx ? 'rgba(198,168,107,0.45)' : 'rgba(148,163,184,0.16)'
      ctx.fillRect(width - 60, 62 + m * 12, mw, 3)
    }

    // Subtle bottom bar.
    ctx.fillStyle = '#141821'
    ctx.fillRect(0, height - 26, width, 26)
    ctx.fillStyle = '#c6a86b'
    ctx.fillRect(0, height - 26, 86, 26)
    ctx.font = '700 12px "Manrope", sans-serif'
    ctx.fillStyle = '#11100d'
    ctx.fillText('Python 3.12', 12, height - 9)
    ctx.font = '500 12px "Manrope", sans-serif'
    ctx.fillStyle = '#8b95a5'
    ctx.fillText(`UTF-8   Spaces: 4   Ln ${activeLineIdx + 1}`, 106, height - 9)

    // Subtle diagonal glass reflection sheen.
    const sheen = ctx.createLinearGradient(0, 0, width * 0.65, height)
    sheen.addColorStop(0, 'rgba(255,255,255,0.045)')
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.01)')
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)')
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, width, height)

    ctx.restore()
    texture.needsUpdate = true
  }

  // Initial black standby paint.
  render(0, 0, 0)

  return {
    texture,
    render,
    dispose: () => texture.dispose(),
  }
}

export function createRadialShadowTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(0, 0, 0, 0.72)')
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export function createWallBiasGlowTexture() {
  const w = 512
  const h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  const g = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2)
  g.addColorStop(0, 'rgba(216, 178, 108, 0.55)')
  g.addColorStop(0.45, 'rgba(92, 170, 235, 0.22)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
