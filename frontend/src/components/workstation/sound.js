// Zero-dependency procedural Web Audio synthesizer for tactile mechanical switch sounds.
let audioCtx = null
let lastSoundAt = 0

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctor()
    } catch {
      return null
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function playKeyClick({ isEnter = false, variant } = {}) {
  try {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
    // Deduplicate overlapping triggers within 45ms (e.g. explicit handler + global delegate).
    if (nowMs - lastSoundAt < 45) return
    lastSoundAt = nowMs

    const ctx = getAudioContext()
    if (!ctx) return

    const mode = variant || (isEnter ? 'primary' : 'key')
    const primary = mode === 'primary' || isEnter
    const soft = mode === 'soft'
    const now = ctx.currentTime

    // Short filtered noise burst simulating keycap bottom-out clack.
    const duration = primary ? 0.085 : soft ? 0.032 : 0.042
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      const env = Math.exp(-i / (bufferSize * 0.22))
      data[i] = (Math.random() * 2 - 1) * env
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(
      primary ? 1450 : (soft ? 2400 : 2050) + Math.random() * 380,
      now,
    )
    filter.Q.setValueAtTime(primary ? 1.8 : 2.5, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(primary ? 0.2 : soft ? 0.065 : 0.095, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.005)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    noise.start(now)

    // Low-frequency switch housing thock body.
    const osc = ctx.createOscillator()
    const oscGain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(primary ? 195 : (soft ? 275 : 230) + Math.random() * 35, now)
    osc.frequency.exponentialRampToValueAtTime(
      primary ? 72 : soft ? 120 : 95,
      now + (primary ? 0.11 : 0.055),
    )
    oscGain.gain.setValueAtTime(primary ? 0.22 : soft ? 0.08 : 0.11, now)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (primary ? 0.12 : 0.06))

    osc.connect(oscGain)
    oscGain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + (primary ? 0.13 : 0.065))

    // Subtle warm confirmation harmonic on primary / Enter actions.
    if (primary) {
      const chime = ctx.createOscillator()
      const chimeGain = ctx.createGain()
      chime.type = 'sine'
      chime.frequency.setValueAtTime(523.25, now + 0.02)
      chime.frequency.exponentialRampToValueAtTime(659.25, now + 0.26)
      chimeGain.gain.setValueAtTime(0.001, now)
      chimeGain.gain.linearRampToValueAtTime(0.075, now + 0.045)
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42)
      chime.connect(chimeGain)
      chimeGain.connect(ctx.destination)
      chime.start(now)
      chime.stop(now + 0.44)
    }
  } catch {
    // Audio playback is optional and must never block UI interactions.
  }
}
