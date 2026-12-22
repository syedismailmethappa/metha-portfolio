import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import Background from './components/Background'
import Footer from './components/Footer'
import Loader from './components/Loader'
import Navbar from './components/Navbar'
import site from './data/site'
import { ThemeProvider } from './hooks/useTheme'
import usePrefersReducedMotion from './hooks/usePrefersReducedMotion'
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
  const reduce = usePrefersReducedMotion()
  const [ready, setReady] = useState(reduce)

  useEffect(() => {
    const title = `${site.name} — ${site.role}`
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', site.intro)
    document.querySelector('meta[name="author"]')?.setAttribute('content', site.name)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', site.intro)
  }, [])

  useEffect(() => {
    if (ready) return undefined
    const timer = window.setTimeout(() => setReady(true), 800)
    return () => window.clearTimeout(timer)
  }, [ready])

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <AnimatePresence>{!ready && <Loader />}</AnimatePresence>
      <div
        className={`relative min-h-screen transition-opacity duration-700 motion-reduce:transition-none ${
          ready ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={ready ? undefined : true}
        inert={ready ? undefined : 'true'}
      >
        <Background />
        <div className="relative z-10 flex min-h-screen flex-col">
          <Navbar />
          <motion.main
            id="main"
            className="flex-1"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Home />
          </motion.main>
          <Footer />
        </div>
      </div>
    </>
  )
}
