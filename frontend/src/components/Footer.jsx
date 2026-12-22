import { useEffect, useState } from 'react'
import { ArrowUp, FileText, Mail } from 'lucide-react'
import site from '../data/site'
import Container from './Container'
import OceanFooter3D from './OceanFooter3D'
import SocialLinks from './SocialLinks'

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
          {/* Realistic 3D Floating-in-Water Navigation Harbor */}
          <OceanFooter3D onNavigateSection={scrollToSection} />

          {/* Ordered Bottom Identity, Direct Actions & Social Dock */}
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
