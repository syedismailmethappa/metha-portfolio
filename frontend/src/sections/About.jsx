import { useState } from 'react'
import { MapPin, Mail } from 'lucide-react'
import site from '../data/site'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import Tilt3D from '../components/Tilt3D'

const skillNames = Object.values(site.skills).flatMap((group) => group.items.map((skill) => skill.name))

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export default function About() {
  const [portraitFailed, setPortraitFailed] = useState(false)

  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <Container>
        {/* Machined brushed marquee bar */}
        <div className="mb-10 flex min-h-14 items-center overflow-hidden rounded-2xl border border-[#c6a86b]/30 bg-[#101218] shadow-[0_6px_0_#06070a,0_18px_36px_-18px_rgba(0,0,0,0.65)]">
          <span className="z-10 flex min-h-14 shrink-0 items-center border-r border-[#c6a86b]/30 bg-gradient-to-b from-[#d8b56f] to-[#a97f36] px-5 text-xs font-bold uppercase tracking-[0.18em] text-[#120f08]">
            Stack
          </span>
          <div
            className="min-w-0 flex-1 overflow-hidden"
            role="group"
            aria-label={`Skills: ${skillNames.join(', ')}`}
          >
            <div className="marquee flex w-max items-center" aria-hidden="true">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex shrink-0 items-center gap-5 px-5 py-4">
                  {skillNames.map((skill) => (
                    <span key={skill} className="whitespace-nowrap text-sm font-medium text-[#f2ecdf]">
                      {skill}
                      <span className="ml-5 text-[#c6a86b]">·</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.86fr_1.14fr]">
          <div className="about-profile-scene">
            <Reveal>
              <Tilt3D maxTilt={7} lift={10} className="group rounded-[1.6rem]">
                <article className="glass overflow-hidden">
                  <div
                    className="float3d-stage relative flex items-center justify-center bg-gradient-to-br from-[#14161e] via-[#1d1914] to-[#6e512b]/80 p-5 pb-7 sm:p-6 sm:pb-8"
                    style={{ '--float-duration': '7.6s', '--float-delay': '-0.6s' }}
                  >
                    <div className="float3d-shadow" aria-hidden="true" />
                    <div className="float3d-media relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#101218]">
                      {site.portrait && !portraitFailed ? (
                        <img
                          src={site.portrait}
                          alt={`${site.name} portrait`}
                          referrerPolicy="no-referrer"
                          onError={() => setPortraitFailed(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-7xl font-semibold text-white">
                          {initials(site.name)}
                        </span>
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#101218]/65 to-transparent"
                      />
                    </div>
                  </div>
                  <div className="depth-pop space-y-3 p-6 pt-3 sm:pt-4">
                    <h3 className="font-display text-3xl font-semibold text-slate-950 dark:text-white">
                      {site.name}
                    </h3>
                    <p className="text-sm font-medium text-gold-700 dark:text-[#d8c08a]">{site.role}</p>
                    <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <MapPin size={15} aria-hidden="true" /> {site.location}
                    </p>
                    <a
                      className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 transition hover:text-gold-700 dark:text-[#f2ecdf] dark:hover:text-[#f4d488]"
                      href={`mailto:${site.email}`}
                    >
                      <Mail size={15} aria-hidden="true" /> {site.email}
                    </a>
                  </div>
                </article>
              </Tilt3D>
            </Reveal>
          </div>

          <div>
            <SectionHeading
              id="about-title"
              index="01"
              eyebrow="About"
              title="About me"
              text={site.about.summary}
            />
            <Reveal delay={0.05}>
              <Tilt3D maxTilt={4} lift={6} className="mt-8 rounded-[1.6rem]">
                <article className="glass p-6 sm:p-7">
                  <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                    {site.about.journeyTitle}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
                    {site.about.journey}
                  </p>
                </article>
              </Tilt3D>
            </Reveal>
            <div className="mt-8">
              <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                {site.about.objectivesTitle}
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {site.about.objectives.map((item, index) => (
                  <Reveal key={item.title} delay={0.07 * index}>
                    <Tilt3D maxTilt={8} lift={8} className="h-full rounded-[1.6rem]">
                      <article className="glass h-full p-5">
                        <p className="font-mono text-xs font-semibold tabular-nums tracking-[0.18em] text-gold-700 dark:text-[#d8c08a]">
                          0{index + 1}
                        </p>
                        <h4 className="mt-3 font-display text-lg font-semibold text-slate-950 dark:text-white">
                          {item.title}
                        </h4>
                        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                          {item.text}
                        </p>
                      </article>
                    </Tilt3D>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
