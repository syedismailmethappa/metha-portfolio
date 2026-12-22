import { lazy, Suspense } from 'react'
import { Download, MapPin } from 'lucide-react'
import site from '../data/site'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import useWebGL from '../hooks/useWebGL'
import Container from '../components/Container'
import OrbFallback, { SceneBoundary } from '../components/OrbFallback'
import SocialLinks from '../components/SocialLinks'

const HeroScene = lazy(() => import('../components/HeroScene'))

function skillNames() {
  return [
    ...site.skills.frontend.items,
    ...site.skills.backend.items,
    ...site.skills.tools.items,
  ].map((item) => item.name)
}

const SKILL_POSITIONS = [
  [22, 20],
  [50, 18],
  [78, 20],
  [20, 34],
  [40, 34],
  [60, 34],
  [80, 34],
  [50, 46],
  [20, 56],
  [80, 56],
  [50, 65],
  [20, 78],
  [40, 78],
  [60, 78],
  [80, 78],
]

export default function Hero() {
  const reduce = usePrefersReducedMotion()
  const webgl = useWebGL()
  const show3d = webgl && !reduce
  const skills = skillNames()

  return (
    <section id="home" className="pb-8 pt-28 sm:pt-32">
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {site.available ? (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:hidden" />
                ) : null}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${site.available ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              </span>
              {site.availabilityLabel}
            </p>

            <h1 className="mt-6 max-w-xl text-balance font-display text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-6xl lg:text-7xl">
              {site.name}
            </h1>
            <p className="mt-3 font-display text-xl sm:text-3xl">
              <span className="text-gradient">{site.role}</span>
            </p>
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <MapPin size={16} aria-hidden="true" /> {site.location}
            </p>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg">{site.intro}</p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a className="btn btn-primary" href="#projects">
                View Projects
              </a>
              <a className="btn btn-secondary" href="#contact">
                Contact Me
              </a>
              <a className="btn btn-ghost" href={site.cvUrl} download>
                <Download size={16} aria-hidden="true" /> Download CV
              </a>
            </div>

            <div className="mt-8">
              <SocialLinks />
            </div>
          </div>

          <div className="hero-art relative h-[420px] sm:h-[520px]">
            <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle_at_center,rgba(198,168,107,0.24),rgba(110,81,43,0.12)_45%,transparent_70%)]" />
            <SceneBoundary fallback={<OrbFallback label="Decorative gradient illustration" />}>
              {show3d ? (
                <Suspense fallback={<OrbFallback label="Loading 3D illustration" />}>
                  <HeroScene />
                </Suspense>
              ) : (
                <OrbFallback
                  label={
                    reduce
                      ? 'Decorative illustration shown instead of animation'
                      : 'Decorative gradient illustration'
                  }
                />
              )}
            </SceneBoundary>
            <div className="hero-skill-field" aria-hidden="true">
              {skills.map((name, index) => {
                const [x, y] = SKILL_POSITIONS[index]
                return (
                  <span
                    key={name}
                    className="hero-skill-chip"
                    style={{
                      '--skill-x': `${x}%`,
                      '--skill-y': `${y}%`,
                      '--skill-depth': `${12 + (index % 4) * 8}px`,
                      '--skill-tilt': `${index % 2 === 0 ? -8 : 8}deg`,
                      '--skill-delay': `${-(index % 5) * 0.45}s`,
                    }}
                  >
                    {name}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
