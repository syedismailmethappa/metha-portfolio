import { useCallback, useRef } from 'react'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'

/**
 * Real CSS 3D perspective tilt wrapper with cursor-tracking specular sheen.
 * Updates transform & glare variables directly on the DOM node for 60fps
 * zero-rerender performance.
 */
export default function Tilt3D({
  children,
  className = '',
  maxTilt = 8,
  lift = 6,
  glare = true,
}) {
  const ref = useRef(null)
  const reduce = usePrefersReducedMotion()

  const handleMove = useCallback(
    (event) => {
      if (reduce || event.pointerType === 'touch') return
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const px = (event.clientX - rect.left) / rect.width
      const py = (event.clientY - rect.top) / rect.height
      const rx = (0.5 - py) * maxTilt * 2
      const ry = (px - 0.5) * maxTilt * 2

      el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`)
      el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`)
      el.style.setProperty('--tilt-z', `${lift}px`)
      el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
      el.style.setProperty('--glare-opacity', '1')
    },
    [lift, maxTilt, reduce],
  )

  const handleLeave = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--tilt-rx', '0deg')
    el.style.setProperty('--tilt-ry', '0deg')
    el.style.setProperty('--tilt-z', '0px')
    el.style.setProperty('--glare-opacity', '0')
  }, [])

  return (
    <div
      ref={ref}
      className={`tilt3d-card ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {glare ? <span className="tilt3d-glare" aria-hidden="true" /> : null}
      {children}
    </div>
  )
}
