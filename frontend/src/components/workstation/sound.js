// Zero-dependency procedural Web Audio synthesizer for tactile mechanical switch sounds.
let audioCtx = null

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

export function playKeyClick({ isEnter = false } = {}) {
  try {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  // Short filtered noise burst simulating keycap bottom-out clack.
  const bufferSize = Math.floor(ctx.sampleRate * (isEnter ? 0.085 : 0.042))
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
  filter.frequency.setValueAtTime(isEnter ? 1450 : 2100 + Math.random() * 450, now)
  filter.Q.setValueAtTime(isEnter ? 1.8 : 2.6, now)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(isEnter ? 0.22 : 0.09, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + (isEnter ? 0.09 : 0.045))

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  noise.start(now)

  // Low-frequency switch housing thock body.
  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(isEnter ? 195 : 230 + Math.random() * 40, now)
  osc.frequency.exponentialRampToValueAtTime(isEnter ? 72 : 95, now + (isEnter ? 0.11 : 0.055))
  oscGain.gain.setValueAtTime(isEnter ? 0.24 : 0.11, now)
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isEnter ? 0.12 : 0.06))

  osc.connect(oscGain)
  oscGain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + (isEnter ? 0.13 : 0.065))

  // Subtle warm confirmation harmonic on Enter key.
  if (isEnter) {
    const chime = ctx.createOscillator()
    const chimeGain = ctx.createGain()
    chime.type = 'sine'
    chime.frequency.setValueAtTime(523.25, now + 0.02)
    chime.frequency.exponentialRampToValueAtTime(659.25, now + 0.26)
    chimeGain.gain.setValueAtTime(0.001, now)
    chimeGain.gain.linearRampToValueAtTime(0.08, now + 0.045)
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42)
    chime.connect(chimeGain)
    chimeGain.connect(ctx.destination)
    chime.start(now)
    chime.stop(now + 0.44)
  }
  } catch {
    // Audio playback is optional and must never block keyboard interactions.
  }
}
