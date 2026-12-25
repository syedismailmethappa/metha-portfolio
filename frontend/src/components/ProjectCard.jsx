import { useState } from 'react'
import { ArrowUpRight, Server } from 'lucide-react'
import Tilt3D from './Tilt3D'

function ProjectArt({ accent }) {
  const [from, to] = accent
  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-2xl"
      style={{ backgroundImage: `linear-gradient(145deg, ${from}, ${to})` }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 240"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="320" cy="36" r="90" fill="white" opacity="0.14" />
        <circle cx="30" cy="210" r="80" fill="black" opacity="0.18" />
        <path
          d="M16 170C120 30 220 50 390 140"
          stroke="white"
          strokeOpacity="0.45"
          strokeWidth="2"
          fill="none"
        />
        <rect x="42" y="42" width="132" height="78" rx="14" fill="white" opacity="0.14" />
      </svg>
    </div>
  )
}

function ProjectLink({ href, children }) {
  const external = href.startsWith('http')
  return (
    <a
      className="btn btn-secondary"
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

export default function ProjectCard({ project, index = 0 }) {
  const [imageFailed, setImageFailed] = useState(false)
  const [from, to] = project.accent
  const floatStyle = {
    '--float-delay': `${-(index * 1.15).toFixed(2)}s`,
    '--float-duration': `${(6.8 + (index % 3) * 0.8).toFixed(1)}s`,
  }

  const primaryHref = project.demo || project.backend
  const primaryExternal = primaryHref ? primaryHref.startsWith('http') : false
  const primaryLinkProps = primaryHref
    ? {
        href: primaryHref,
        ...(primaryExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      }
    : null

  return (
    <Tilt3D maxTilt={project.featured ? 3.5 : 5.5} lift={8} className="group h-full rounded-[1.6rem]">
      <article className="glass h-full overflow-hidden">
        <div className={project.featured ? 'grid h-full grid-cols-1 items-stretch lg:grid-cols-2' : 'flex h-full flex-col'}>
          <div
            className="float3d-stage relative flex items-center justify-center p-5 pb-7 sm:p-6 sm:pb-8 lg:h-full"
            style={{
              ...floatStyle,
              backgroundImage: `radial-gradient(circle at 30% 20%, ${to}2e, transparent 62%), linear-gradient(155deg, ${from}38, transparent 78%)`,
            }}
          >
            <div className="float3d-shadow" aria-hidden="true" />
            {primaryLinkProps ? (
              <a
                {...primaryLinkProps}
                aria-label={`Open ${project.title} ${project.demo ? 'live demo' : 'backend'}`}
                className="float3d-media block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#060d18] transition-transform duration-300 group-hover:scale-[1.015] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
              >
                {project.image && !imageFailed ? (
                  <img
                    src={project.image}
                    alt={`${project.title} preview`}
                    referrerPolicy="no-referrer"
                    loading={project.featured ? 'eager' : 'lazy'}
                    onError={() => setImageFailed(true)}
                    className={
                      project.imageFit === 'contain'
                        ? 'h-full w-full object-contain'
                        : 'h-full w-full object-cover'
                    }
                  />
                ) : (
                  <ProjectArt accent={project.accent} />
                )}
              </a>
            ) : (
              <div className="float3d-media aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#060d18]">
                {project.image && !imageFailed ? (
                  <img
                    src={project.image}
                    alt={`${project.title} preview`}
                    referrerPolicy="no-referrer"
                    loading={project.featured ? 'eager' : 'lazy'}
                    onError={() => setImageFailed(true)}
                    className={
                      project.imageFit === 'contain'
                        ? 'h-full w-full object-contain'
                        : 'h-full w-full object-cover'
                    }
                  />
                ) : (
                  <ProjectArt accent={project.accent} />
                )}
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between p-6 pt-3 sm:p-7 sm:pt-4 lg:pt-7">
            <div>
              <p className="text-xs font-medium text-gold-700 dark:text-[#d8c08a]">
                {project.stack.join(' · ')}
              </p>
              <h3 className="mt-2.5 font-display text-2xl font-semibold text-slate-950 dark:text-white">
                {primaryLinkProps ? (
                  <a
                    {...primaryLinkProps}
                    className="transition-colors hover:text-gold-700 dark:hover:text-[#e7cf98] focus-visible:outline-none focus-visible:underline"
                  >
                    {project.title}
                  </a>
                ) : (
                  project.title
                )}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {project.summary}
              </p>
            </div>
            {project.demo || project.backend ? (
              <div className="mt-6 flex flex-wrap gap-3">
                {project.demo ? (
                  <ProjectLink href={project.demo}>
                    <ArrowUpRight size={16} aria-hidden="true" /> Live demo
                  </ProjectLink>
                ) : null}
                {project.backend ? (
                  <ProjectLink href={project.backend}>
                    <Server size={16} aria-hidden="true" /> Backend
                  </ProjectLink>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </article>
    </Tilt3D>
  )
}
