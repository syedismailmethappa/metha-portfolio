import { Github, Linkedin, Mail } from 'lucide-react'
import site from '../data/site'

export default function SocialLinks({ email = false }) {
  const items = [
    { href: site.github, label: 'GitHub', icon: Github },
    { href: site.linkedin, label: 'LinkedIn', icon: Linkedin },
  ]

  if (email) {
    items.push({ href: `mailto:${site.email}`, label: 'Email', icon: Mail })
  }

  return (
    <ul className="flex items-center gap-3">
      {items.map((item) => {
        const Icon = item.icon
        const external = item.href.startsWith('http')
        return (
          <li key={item.label}>
            <a
              className="icon-btn"
              href={item.href}
              aria-label={item.label}
              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
            >
              <Icon size={18} aria-hidden="true" />
            </a>
          </li>
        )
      })}
    </ul>
  )
}
