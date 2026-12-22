import { useCallback, useEffect, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import Background from './components/Background'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import { playKeyClick } from './components/workstation/sound'
import site from './data/site'
import { ThemeProvider } from './hooks/useTheme'
import Home from './pages/Home'

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <Shell />
      </MotionConfig>
    </ThemeProvider>
  )
}

function getInteractiveControl(target) {
  if (!(target instanceof Element)) return null
  return target.closest(
    'button, [role="button"], a.btn, a.icon-btn, a.keycap-primary, a[data-sound]',
  )
}

function isControlDisabled(el) {
  return Boolean(
    el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true',
  )
}

function triggerControlSound(el) {
  const isPrimary =
    el.matches('.btn-primary, .keycap-primary, button[type="submit"]') ||
    el.dataset.sound === 'primary'
  const isSoft = el.matches('.icon-btn, .btn-ghost') || el.dataset.sound === 'soft'
  playKeyClick({
    isEnter: isPrimary,
    variant: isPrimary ? 'primary' : isSoft ? 'soft' : 'key',
  })
}

function Shell() {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const title = `${site.name} — ${site.role}`
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', site.intro)
    document.querySelector('meta[name="author"]')?.setAttribute('content', site.name)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', site.intro)
  }, [])

  // Play a subtle tactile mechanical switch sound whenever any UI button is pressed.
  useEffect(() => {
    const onPointerDown = (event) => {
      if (event.button && event.button !== 0) return
      const control = getInteractiveControl(event.target)
      if (!control || isControlDisabled(control)) return
      triggerControlSound(control)
    }

    const onKeyDown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const control = getInteractiveControl(event.target)
      if (!control || isControlDisabled(control)) return
      triggerControlSound(control)
    }

    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  // Lock page scroll while visitors are on the full-screen 3D keyboard entry gate.
  useEffect(() => {
    if (!entered) {
      document.body.style.overflow = 'hidden'
      window.scrollTo({ top: 0, behavior: 'auto' })
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [entered])

  const handleEnter = useCallback(() => setEntered(true), [])
  const handleReturnToKeyboard = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setEntered(false)
  }, [])

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="relative min-h-screen">
        <Background />
        <div className="relative z-10 flex min-h-screen flex-col">
          {entered ? <Navbar /> : null}
          <motion.main id="main" className="flex-1" initial={false} animate={{ opacity: 1 }}>
            <Home
              entered={entered}
              onEnter={handleEnter}
              onReturnToKeyboard={handleReturnToKeyboard}
            />
          </motion.main>
          {entered ? <Footer /> : null}
        </div>
      </div>
    </>
  )
}
