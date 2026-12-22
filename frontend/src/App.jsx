import { useCallback, useEffect, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import Background from './components/Background'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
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
