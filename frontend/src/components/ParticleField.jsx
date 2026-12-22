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
    let running = !reduce

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const seed = () => {
      dots.length = 0
      const count = window.innerWidth < 768 ? 22 : 46
      for (let index = 0; index < count; index += 1) {
        dots.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 1.3 + 0.4,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
        })
      }
    }

    const draw = () => {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
      context.fillStyle = theme === 'dark' ? 'rgba(232, 216, 181, 0.42)' : 'rgba(142, 109, 57, 0.28)'
      dots.forEach((dot) => {
        if (running) {
          dot.x += dot.vx
          dot.y += dot.vy
          if (dot.x < 0 || dot.x > window.innerWidth) dot.vx *= -1
          if (dot.y < 0 || dot.y > window.innerHeight) dot.vy *= -1
        }
        context.beginPath()
        context.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2)
        context.fill()
      })
    }

    const loop = () => {
      draw()
      if (running) frame = window.requestAnimationFrame(loop)
    }

    resize()
    seed()
    loop()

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
