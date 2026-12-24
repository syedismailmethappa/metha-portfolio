import { useEffect, useRef } from 'react'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import useTheme from '../hooks/useTheme'

export default function ParticleField() {
  const canvasRef = useRef(null)
  const reduce = usePrefersReducedMotion()
  const { theme } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const context = canvas.getContext('2d')
    if (!context) return undefined

    const dots = []
    let frame = 0
    let lastTime = 0
    let running = !reduce
    let vw = window.innerWidth
    let vh = window.innerHeight
    const FRAME_INTERVAL = 1000 / 24

    const resize = () => {
      vw = window.innerWidth
      vh = window.innerHeight
      canvas.width = vw
      canvas.height = vh
      context.setTransform(1, 0, 0, 1, 0, 0)
    }

    const seed = () => {
      dots.length = 0
      const count = vw < 768 ? 14 : 30
      for (let index = 0; index < count; index += 1) {
        dots.push({
          x: Math.random() * vw,
          y: Math.random() * vh,
          r: Math.random() * 1.3 + 0.4,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
        })
      }
    }

    const draw = () => {
      context.clearRect(0, 0, vw, vh)
      context.fillStyle = theme === 'dark' ? 'rgba(232, 216, 181, 0.42)' : 'rgba(142, 109, 57, 0.28)'
      for (let i = 0; i < dots.length; i += 1) {
        const dot = dots[i]
        if (running) {
          dot.x += dot.vx
          dot.y += dot.vy
          if (dot.x < 0 || dot.x > vw) dot.vx *= -1
          if (dot.y < 0 || dot.y > vh) dot.vy *= -1
        }
        context.beginPath()
        context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2)
        context.fill()
      }
    }

    const loop = (now = 0) => {
      if (running && now - lastTime >= FRAME_INTERVAL) {
        lastTime = now
        draw()
      } else if (!running) {
        draw()
      }
      if (running) frame = window.requestAnimationFrame(loop)
    }

    resize()
    seed()
    draw()
    if (running) frame = window.requestAnimationFrame(loop)

    const onResize = () => {
      resize()
      seed()
      if (!running) draw()
    }

    const onVisibility = () => {
      const shouldRun = !document.hidden && !reduce
      if (shouldRun && !running) {
        running = true
        loop()
      } else if (!shouldRun) {
        running = false
        window.cancelAnimationFrame(frame)
      }
    }

    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      running = false
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reduce, theme])

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
}
