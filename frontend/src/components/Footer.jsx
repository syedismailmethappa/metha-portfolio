import { useEffect, useState } from 'react'
import { ArrowUp, FileText, Mail } from 'lucide-react'
import site, { SECTION_LINKS } from '../data/site'
import Container from './Container'
import SocialLinks from './SocialLinks'

function scrollToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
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
        aria-label="Website footer"
        className="relative z-10 mt-10 border-t border-slate-200/80 pb-20 pt-10 dark:border-white/10"
      >
        <Container>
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

            <nav aria-label="Footer navigation">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {SECTION_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      className="text-slate-600 transition hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                      href={`#${item.id}`}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex flex-col gap-3.5 lg:items-end">
              <SocialLinks email />
              <div className="flex flex-wrap items-center gap-3">
                <a
                  data-sound="soft"
                  className="btn btn-secondary h-10 px-3.5 py-1.5 text-xs"
                  href={`mailto:${site.email}`}
                >
                  <Mail size={14} aria-hidden="true" />
                  <span>{site.email}</span>
                </a>
                {site.cvUrl ? (
                  <a
                    data-sound="soft"
                    className="btn btn-secondary h-10 px-3.5 py-1.5 text-xs"
                    href={site.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={14} aria-hidden="true" />
                    <span>Resume / CV</span>
                  </a>
                ) : null}
              </div>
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
