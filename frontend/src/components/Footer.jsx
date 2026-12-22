import { useEffect, useState } from 'react'
import { ArrowUp, ArrowUpRight, FileText, Mail } from 'lucide-react'
import site, { SECTION_LINKS } from '../data/site'
import Container from './Container'
import OceanFooter3D from './OceanFooter3D'
import SocialLinks from './SocialLinks'

const SECTION_DESCRIPTIONS = {
  home: '3D keyboard entrance & workstation',
  about: 'Developer story & core objectives',
  skills: 'Interactive 3D Brain of all 15 skills',
  projects: 'Full-stack apps & live builds',
  experience: 'Degree & verified certifications',
  contact: 'Interactive 3D dispatch console',
}

function scrollToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
}

function scrollToSection(id) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
}

export default function Footer() {
  const [visible, setVisible] = useState(false)
  const year = new Date().getFullYear()

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <footer
        aria-label="Website navigation harbor and footer"
        className="relative z-10 mt-10 border-t border-slate-200/80 bg-gradient-to-b from-transparent via-[#0b1623]/10 to-[#060c14]/95 pb-20 pt-14 dark:border-white/10 dark:via-[#07101b]/70 dark:to-[#04080f]"
      >
        <Container className="space-y-8">
          {/* 1. Realistic 3D Floating-in-Water Navigation Harbor */}
          <OceanFooter3D onNavigateSection={scrollToSection} />

          {/* 2. Ordered Floating Section Dock Cards (01 -> 06) */}
          <nav aria-label="Ordered section directory">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-gold-700 dark:text-[#d8c08a]">
                Ordered Site Directory · 01 — 06
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Select any floating card or buoy above to jump directly to a section
              </p>
            </div>

            <ol className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {SECTION_LINKS.map((item, idx) => (
                <li
                  key={item.id}
                  className="water-float-card"
                  style={{ '--water-delay': `${idx * -0.9}s` }}
                >
                  <a
                    href={`#${item.id}`}
                    data-sound="key"
                    className="group glass flex h-full flex-col justify-between rounded-2xl p-4 transition duration-300 hover:-translate-y-1.5 hover:border-[#d8b56f]/70"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold tracking-[0.16em] text-gold-700 dark:text-[#d8b56f]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <ArrowUpRight
                        size={14}
                        aria-hidden="true"
                        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold-600 dark:group-hover:text-[#f4d488]"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                        {SECTION_DESCRIPTIONS[item.id] || `Jump to ${item.label}`}
                      </p>
                    </div>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* 3. Ordered Bottom Identity, Direct Actions & Social Dock */}
          <div className="glass flex flex-col gap-6 rounded-[1.6rem] p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                {site.name}
              </p>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {site.role} · {site.location}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                © {year} {site.name}. All rights reserved.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                data-sound="soft"
                className="btn btn-secondary h-11 px-4 py-2 text-xs sm:text-sm"
                href={`mailto:${site.email}`}
              >
                <Mail size={15} aria-hidden="true" />
                <span>{site.email}</span>
              </a>
              {site.cvUrl ? (
                <a
                  data-sound="soft"
                  className="btn btn-secondary h-11 px-4 py-2 text-xs sm:text-sm"
                  href={site.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText size={15} aria-hidden="true" />
                  <span>Resume / CV</span>
                </a>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-4 lg:justify-end">
              <SocialLinks email />
            </div>
          </div>
        </Container>
      </footer>

      {visible ? (
        <button
          type="button"
          className="icon-btn fixed bottom-6 right-5 z-30 shadow-lg sm:right-8"
          onClick={scrollToTop}
          aria-label="Back to top"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      ) : null}
    </>
  )
}
