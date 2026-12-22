import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, CornerDownLeft, Download, Keyboard } from 'lucide-react'
import site from '../data/site'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import useWebGL from '../hooks/useWebGL'
import Container from '../components/Container'
import { SceneBoundary } from '../components/OrbFallback'
import SocialLinks from '../components/SocialLinks'
import { playKeyClick } from '../components/workstation/sound'

const WorkstationScene = lazy(() => import('../components/WorkstationScene'))

function KeyboardFallback({ onEnter }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#08090d] px-6 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(198,168,107,0.22),rgba(42,88,136,0.12)_42%,transparent_72%)]" />
      <p className="relative text-xs font-medium tracking-[0.22em] text-[#d8c08a] uppercase">
        {site.role}
      </p>
      <h1 className="relative mt-4 font-display text-4xl font-semibold text-white sm:text-6xl">
        {site.name}
      </h1>
      <button
        type="button"
        onClick={onEnter}
        className="keycap-primary relative mt-9 inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-bold tracking-wide"
      >
        <CornerDownLeft size={16} aria-hidden="true" />
        Enter Portfolio
      </button>
    </div>
  )
}

export default function Hero({ entered, onEnter, onReturnToKeyboard }) {
  const reduce = usePrefersReducedMotion()
  const webgl = useWebGL()
  const [contextLost, setContextLost] = useState(false)
  const [sceneFailed, setSceneFailed] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const show3d = webgl && !reduce && !contextLost && !sceneFailed

  const [transitioning, setTransitioning] = useState(false)
  const [heroRevealed, setHeroRevealed] = useState(entered)
  const [enterSignal, setEnterSignal] = useState(0)
  const [returnSignal, setReturnSignal] = useState(0)
  const [typedBuffer, setTypedBuffer] = useState('')
  const safetyTimerRef = useRef(null)
  const enterCompletedRef = useRef(entered)

  const clearSafetyTimer = useCallback(() => {
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }
  }, [])

  useEffect(() => () => clearSafetyTimer(), [clearSafetyTimer])

  const finishEnter = useCallback(() => {
    clearSafetyTimer()
    if (enterCompletedRef.current) return
    enterCompletedRef.current = true
    setTransitioning(false)
    setHeroRevealed(true)
    onEnter?.()
  }, [clearSafetyTimer, onEnter])

  // Trigger the tactile 3D ENTER slam & camera dive into the portfolio workstation.
  const triggerEnter = useCallback(() => {
    if (entered || transitioning) return
    try {
      playKeyClick({ isEnter: true })
    } catch {
      // Optional audio cue must never prevent entering the portfolio.
    }
    setTypedBuffer('')
    if (show3d && sceneReady) {
      enterCompletedRef.current = false
      setTransitioning(true)
      setEnterSignal((n) => n + 1)
      // Guarantee transition finishes even if a browser stalls requestAnimationFrame or WebGL.
      clearSafetyTimer()
      safetyTimerRef.current = window.setTimeout(() => {
        finishEnter()
      }, 3600)
    } else {
      enterCompletedRef.current = false
      finishEnter()
    }
  }, [clearSafetyTimer, entered, finishEnter, sceneReady, show3d, transitioning])

  const handleTransitionComplete = useCallback(() => {
    finishEnter()
  }, [finishEnter])

  const handleSceneReady = useCallback(() => {
    setSceneReady(true)
  }, [])

  const handleSceneUnavailable = useCallback(() => {
    setSceneReady(false)
    if (transitioning) {
      finishEnter()
    }
  }, [finishEnter, transitioning])

  const handleSceneError = useCallback(() => {
    setSceneFailed(true)
    handleSceneUnavailable()
  }, [handleSceneUnavailable])

  const handleContextLost = useCallback(() => {
    setContextLost(true)
    handleSceneUnavailable()
  }, [handleSceneUnavailable])

  const handleReturn = useCallback(() => {
    clearSafetyTimer()
    enterCompletedRef.current = false
    setHeroRevealed(false)
    setTransitioning(false)
    setReturnSignal((n) => n + 1)
    onReturnToKeyboard?.()
  }, [clearSafetyTimer, onReturnToKeyboard])

  const handleKeyTyped = useCallback(
    (key) => {
      if (entered || transitioning || key.code === 'Enter') return
      if (key.code === 'Backspace') {
        setTypedBuffer((cur) => cur.slice(0, -1))
      } else if (key.code === ' ') {
        setTypedBuffer((cur) => (cur + ' ').slice(-22))
      } else if (key.legend && key.legend.length === 1) {
        setTypedBuffer((cur) => (cur + key.legend).slice(-22))
      }
    },
    [entered, transitioning],
  )

  // Physical keyboard Enter key triggers the exact same 3D key dive!
  useEffect(() => {
    if (entered || transitioning) return undefined
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'Enter' || event.code === 'Enter' || event.code === 'NumpadEnter') {
        event.preventDefault()
        triggerEnter()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [entered, transitioning, triggerEnter])

  const onGate = !entered && !transitioning

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] w-full items-end overflow-hidden bg-[#08090d] text-white lg:items-center"
    >
      {/* Full-viewport interactive 3D keyboard & workstation canvas */}
      <div className="absolute inset-0 z-0">
        <SceneBoundary fallback={<KeyboardFallback onEnter={triggerEnter} />} onError={handleSceneError}>
          {show3d ? (
            <Suspense fallback={<KeyboardFallback onEnter={triggerEnter} />}>
              <WorkstationScene
                entered={entered}
                enterSignal={enterSignal}
                returnSignal={returnSignal}
                onReady={handleSceneReady}
                onEnterKey={triggerEnter}
                onTransitionComplete={handleTransitionComplete}
                onKeyTyped={handleKeyTyped}
                onContextLost={handleContextLost}
              />
            </Suspense>
          ) : (
            <KeyboardFallback onEnter={triggerEnter} />
          )}
        </SceneBoundary>
      </div>

      {/* Measured contrast scrim revealed smoothly with portfolio hero copy */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 ${
          heroRevealed ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(96deg, rgba(8,9,13,0.92) 0%, rgba(8,9,13,0.72) 34%, rgba(8,9,13,0.18) 62%, rgba(8,9,13,0.06) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-36 bg-gradient-to-t from-[#08090d]/90 via-[#08090d]/35 to-transparent"
      />

      {/* GATE OVERLAY: Clean minimal framing around the full-screen 3D keyboard */}
      <AnimatePresence>
        {show3d && onGate ? (
          <>
            <motion.div
              key="gate-header"
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-x-0 top-12 z-20 flex flex-col items-center px-6 text-center sm:top-14"
            >
              <p className="text-xs font-medium tracking-[0.26em] text-[#d8c08a] uppercase">
                Python Full-Stack Developer
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.8)] sm:text-5xl">
                {site.name}
              </h1>
              {typedBuffer ? (
                <p className="mt-3 rounded-lg border border-[#c6a86b]/35 bg-[#0e1016]/[0.88] px-3.5 py-1 font-mono text-xs tracking-wider text-[#f4ebd5]">
                  {typedBuffer}
                  <span className="ml-0.5 text-[#d8b56f]">|</span>
                </p>
              ) : null}
            </motion.div>

            <motion.div
              key="gate-footer"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex flex-col items-center gap-3 px-6 text-center sm:bottom-10"
            >
              <p className="text-sm font-medium text-[#e6dfd1] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                Click the glowing <span className="font-semibold text-[#f4d488]">ENTER</span> key on the 3D keyboard
              </p>
              <button
                type="button"
                onClick={triggerEnter}
                className="keycap-primary pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold tracking-[0.14em] uppercase"
              >
                <CornerDownLeft size={15} aria-hidden="true" />
                Enter Portfolio
              </button>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>

      {/* PORTFOLIO HERO OVERLAY (revealed smoothly after ENTER camera dive) */}
      <Container className="pointer-events-none relative z-10 w-full pb-20 pt-28 sm:pb-24 lg:py-24">
        <AnimatePresence>
          {heroRevealed ? (
            <motion.div
              key="hero-copy"
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto max-w-xl"
            >
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide text-[#d5ccbc]">
                <span>{site.location}</span>
                <span aria-hidden="true" className="text-[#c6a86b]">
                  ·
                </span>
                <span>{site.availabilityLabel}</span>
              </p>

              <h1 className="mt-4 text-balance font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                {site.name}
              </h1>

              <p className="mt-3 font-display text-xl sm:text-2xl lg:text-[1.75rem]">
                <span className="bg-gradient-to-r from-[#d8c08a] via-[#c6a86b] to-[#fff1cf] bg-clip-text text-transparent">
                  Python Full-Stack Developer
                </span>
              </p>

              <p className="mt-5 max-w-md text-sm leading-7 text-[#e0d8c8] sm:text-base">
                {site.intro}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a className="btn btn-primary" href="#projects">
                  View Projects
                </a>
                <a
                  className="btn border border-white/25 bg-[#151822]/85 text-white shadow-[0_4px_0_#07080b] hover:border-[#d8b56f]/70 hover:text-[#f4ebd5]"
                  href="#about"
                >
                  About Me
                </a>
                <a
                  className="btn btn-ghost text-[#e6dfd1] hover:bg-white/10 hover:text-white"
                  href={site.cvUrl}
                  download
                >
                  <Download size={15} aria-hidden="true" />
                  Download CV
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4 [&_a]:border-white/20 [&_a]:bg-[#161922]/85 [&_a]:text-[#f4ebd5] [&_a:hover]:border-[#d8b56f]/70 [&_a:hover]:text-white">
                <SocialLinks />
                {show3d ? (
                  <button
                    type="button"
                    onClick={handleReturn}
                    className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-[#141720]/80 px-4 text-xs font-medium text-[#d5ccbc] transition hover:border-[#d8b56f]/60 hover:text-white"
                  >
                    <Keyboard size={14} aria-hidden="true" />
                    Back to Keyboard
                  </button>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Container>

      {/* Scroll cue once inside portfolio */}
      {heroRevealed ? (
        <motion.a
          href="#about"
          aria-label="Scroll to About section"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-medium tracking-[0.22em] text-[#d8c08a] transition hover:opacity-100 md:flex"
        >
          <span>SCROLL</span>
          <ArrowDown size={14} aria-hidden="true" />
        </motion.a>
      ) : null}
    </section>
  )
}
