import { useEffect, useRef, useState } from 'react'
import {
  Atom,
  Braces,
  Cable,
  Code2,
  Database,
  GitBranch,
  Github,
  Palette,
  Send,
  Server,
  TerminalSquare,
  Wind,
  Workflow,
  X,
} from 'lucide-react'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'

const ICONS = {
  Atom,
  Braces,
  Cable,
  Code2,
  Database,
  GitBranch,
  Github,
  Palette,
  Send,
  Server,
  TerminalSquare,
  Wind,
  Workflow,
}

export default function SkillCard({ group }) {
  const reduce = usePrefersReducedMotion()
  const [selectedSkill, setSelectedSkill] = useState(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (selectedSkill && dialog && !dialog.open) dialog.showModal()
  }, [selectedSkill])

  return (
    <article className="glass flex h-full flex-col p-6 sm:p-7">
      <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">{group.title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{group.summary}</p>
      <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {group.items.map((item) => {
          const Icon = ICONS[item.icon] || Code2
          return (
            <li key={item.name}>
              <button
                type="button"
                className={`skill-pill w-full cursor-pointer text-left ${reduce ? 'hover:translate-y-0' : ''}`}
                aria-haspopup="dialog"
                aria-label={`View ${item.name} code example`}
                onClick={() => setSelectedSkill(item)}
              >
                <Icon size={16} aria-hidden="true" className="text-gold-700 dark:text-gold-200" />
                <span>{item.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {selectedSkill ? (
        <dialog
          ref={dialogRef}
          className="skill-code-dialog max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 bg-slate-950 p-0 text-white shadow-2xl"
          aria-labelledby="skill-code-title"
          aria-describedby="skill-code-description"
          onClose={() => setSelectedSkill(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close()
          }}
        >
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-200">Code example</p>
                <h3 id="skill-code-title" className="mt-2 font-display text-2xl font-semibold">
                  {selectedSkill.name}
                </h3>
                <p id="skill-code-description" className="mt-2 text-sm text-slate-300">
                  A quick {selectedSkill.language} example.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn shrink-0"
                aria-label={`Close ${selectedSkill.name} code example`}
                onClick={() => dialogRef.current?.close()}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <pre className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-sm leading-6 text-slate-100">
              <code>{selectedSkill.example}</code>
            </pre>
          </div>
        </dialog>
      ) : null}
    </article>
  )
}
