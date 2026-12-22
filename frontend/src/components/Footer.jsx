import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import site, { SECTION_LINKS } from '../data/site'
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
      <footer className="relative z-10 border-t border-slate-200/80 pb-24 dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-display text-2xl font-semibold">{site.name}</p>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {site.role} · {site.location}
            </p>
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">© {year} {site.name}. All rights reserved.</p>
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {SECTION_LINKS.map((item) => (
              <li key={item.id}>
                <a className="text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white" href={`#${item.id}`}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-4">
            <SocialLinks email />
            <a className="text-sm font-medium text-slate-800 hover:text-gold-700 dark:text-slate-100 dark:hover:text-gold-200" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </div>
        </div>
      </footer>

      {visible ? (
        <button type="button" className="icon-btn fixed bottom-6 right-5 z-30 shadow-lg sm:right-8" onClick={scrollToTop} aria-label="Back to top">
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      ) : null}
    </>
  )
}
