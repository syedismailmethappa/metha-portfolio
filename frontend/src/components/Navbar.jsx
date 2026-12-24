import { useEffect, useState } from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import site, { SECTION_LINKS } from '../data/site'
import useActiveSection from '../hooks/useActiveSection'
import useTheme from '../hooks/useTheme'

const SECTION_IDS = SECTION_LINKS.map((item) => item.id)

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export default function Navbar() {
  const active = useActiveSection(SECTION_IDS)
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth >= 768) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const themeLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  const onDarkHero = !scrolled && !open

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition ${
        scrolled || open
          ? 'border-slate-200/80 bg-mist/95 md:backdrop-blur-sm dark:border-white/10 dark:bg-ink/95'
          : 'border-transparent bg-gradient-to-b from-[#09090c]/65 to-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6" aria-label="Primary">
        <a
          href="#home"
          className={`brand-link flex items-center gap-3 whitespace-nowrap font-display text-lg font-semibold transition ${
            onDarkHero ? 'text-white' : 'text-slate-950 dark:text-white'
          }`}
          aria-label={`${site.name} home`}
        >
          <span className="brand-monogram" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <defs>
                <linearGradient id="monogram-metal" x1="7" y1="5" x2="41" y2="43" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#F4EBD5" />
                  <stop offset="0.48" stopColor="#C6A86B" />
                  <stop offset="1" stopColor="#6E512B" />
                </linearGradient>
                <radialGradient id="monogram-core" cx="0" cy="0" r="1" gradientTransform="translate(16 12) rotate(55) scale(35)" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#302514" />
                  <stop offset="1" stopColor="#11100D" />
                </radialGradient>
              </defs>
              <circle cx="24" cy="24" r="22.5" fill="url(#monogram-metal)" />
              <circle cx="24" cy="24" r="19.3" fill="url(#monogram-core)" stroke="#F4EBD5" strokeOpacity="0.85" strokeWidth="0.8" />
              <circle cx="24" cy="24" r="16.4" stroke="#C6A86B" strokeOpacity="0.55" strokeWidth="0.45" />
              <path d="M24 3.8v3.1M24 41.1v3.1M3.8 24h3.1M41.1 24h3.1" stroke="#F4EBD5" strokeLinecap="round" strokeWidth="1.1" />
              <text x="24" y="28.5" fill="#F4EBD5" fontFamily="'Playfair Display', Georgia, serif" fontSize="14" fontWeight="600" letterSpacing="-1" textAnchor="middle">
                {initials(site.name)}
              </text>
              <path d="M18 32.5h12" stroke="#C6A86B" strokeLinecap="round" strokeWidth="0.8" />
              <circle cx="24" cy="35.6" r="1" fill="#E8D8B5" />
            </svg>
          </span>
          <span className="hidden sm:inline">{site.name}</span>
        </a>

        <ul className="hidden items-center gap-6 md:flex">
          {SECTION_LINKS.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active === item.id ? 'true' : undefined}
                className={`whitespace-nowrap text-sm font-medium transition ${
                  active === item.id
                    ? onDarkHero
                      ? 'text-[#f4ebd5]'
                      : 'text-gold-700 dark:text-gold-200'
                    : onDarkHero
                      ? 'text-[#d5ccbc] hover:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`icon-btn ${
              onDarkHero
                ? '!border-white/20 !bg-[#141310]/75 !text-[#f4ebd5] hover:!border-[#c6a86b]/70 hover:!text-white'
                : ''
            }`}
            onClick={toggleTheme}
            aria-pressed={theme === 'dark'}
            aria-label={themeLabel}
          >
            {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`icon-btn md:hidden ${
              onDarkHero
                ? '!border-white/20 !bg-[#141310]/75 !text-[#f4ebd5] hover:!border-[#c6a86b]/70 hover:!text-white'
                : ''
            }`}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      {open ? (
        <div id="mobile-menu" className="border-t border-slate-200/80 bg-mist/95 px-5 py-4 dark:border-white/10 dark:bg-ink/95 md:hidden">
          <ul className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="block rounded-2xl px-3 py-3 text-base font-medium text-slate-800 hover:bg-slate-900/5 dark:text-slate-100 dark:hover:bg-white/5"
                  aria-current={active === item.id ? 'true' : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </header>
  )
}
