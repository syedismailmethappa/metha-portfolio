import { motion } from 'framer-motion'
import { ArrowUpRight, Github } from 'lucide-react'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'

function ProjectArt({ accent }) {
  const [from, to] = accent
  return (
    <div
      className="relative min-h-52 overflow-hidden"
      style={{ backgroundImage: `linear-gradient(145deg, ${from}, ${to})` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 240" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <circle cx="320" cy="36" r="90" fill="white" opacity="0.16" />
        <circle cx="30" cy="210" r="80" fill="black" opacity="0.12" />
        <path d="M16 170C120 30 220 50 390 140" stroke="white" strokeOpacity="0.5" strokeWidth="2" fill="none" />
        <rect x="42" y="42" width="132" height="78" rx="18" fill="white" opacity="0.16" />
      </svg>
    </div>
  )
}

function ProjectLink({ href, children }) {
  const external = href.startsWith('http')
  return (
    <a className="btn btn-secondary" href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {children}
    </a>
  )
}

export default function ProjectCard({ project }) {
  const reduce = usePrefersReducedMotion()

  return (
    <motion.article
      className={`glass h-full overflow-hidden transition duration-300 hover:border-gold-400/50 ${
        project.featured ? 'lg:col-span-2' : ''
      }`}
      whileHover={reduce ? undefined : { y: -6 }}
    >
      <div className={project.featured ? 'grid grid-cols-1 lg:grid-cols-2' : ''}>
        {project.image ? (
          <img src={project.image} alt={`${project.title} preview`} className="h-52 w-full object-cover lg:h-full" />
        ) : (
          <ProjectArt accent={project.accent} />
        )}
        <div className="flex flex-col p-6 sm:p-7">
          <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">{project.title}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{project.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {project.stack.map((item) => (
              <li
                key={item}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              >
                {item}
              </li>
            ))}
          </ul>
          {project.github || project.demo ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {project.github ? (
                <ProjectLink href={project.github}>
                  <Github size={16} aria-hidden="true" /> GitHub
                </ProjectLink>
              ) : null}
              {project.demo ? (
                <ProjectLink href={project.demo}>
                  <ArrowUpRight size={16} aria-hidden="true" /> Live demo
                </ProjectLink>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </motion.article>
  )
}
