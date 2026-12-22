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
import Tilt3D from './Tilt3D'
import { playKeyClick } from './workstation/sound'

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
  const [selectedSkill, setSelectedSkill] = useState(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (selectedSkill && dialog && !dialog.open) dialog.showModal()
  }, [selectedSkill])

  return (
    <Tilt3D maxTilt={5} lift={8} className="h-full rounded-[1.6rem]">
      <article className="glass flex h-full flex-col p-6 sm:p-7">
        <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
          {group.title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{group.summary}</p>
        <ul className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {group.items.map((item) => {
            const Icon = ICONS[item.icon] || Code2
            return (
              <li key={item.name}>
                <button
                  type="button"
                  className="skill-pill w-full cursor-pointer text-left"
                  aria-haspopup="dialog"
                  aria-label={`View ${item.name} code example`}
                  onClick={() => {
                    playKeyClick({ isEnter: false })
                    setSelectedSkill(item)
                  }}
                >
                  <Icon
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-gold-700 dark:text-[#d8c08a]"
                  />
                  <span className="truncate">{item.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {selectedSkill ? (
          <dialog
            ref={dialogRef}
            className="skill-code-dialog max-h-[90vh] overflow-y-auto rounded-2xl border border-[#c6a86b]/30 bg-[#0d1016] p-0 text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            aria-labelledby="skill-code-title"
            aria-describedby="skill-code-description"
            onClose={() => setSelectedSkill(null)}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.close()
            }}
          >
            <div className="border-b border-white/10 bg-[#141821] px-6 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-medium text-[#d8c08a]">
                    {selectedSkill.language}
                  </p>
                  <h3 id="skill-code-title" className="mt-1 font-display text-2xl font-semibold">
                    {selectedSkill.name}
                  </h3>
                </div>
                <button
                  type="button"
                  className="icon-btn shrink-0 !border-white/15 !bg-[#1a1e28] !text-white"
                  aria-label={`Close ${selectedSkill.name} code example`}
                  onClick={() => dialogRef.current?.close()}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <p id="skill-code-description" className="mt-1.5 text-sm text-slate-300">
                Quick code snippet.
              </p>
            </div>
            <div className="p-6 sm:p-7">
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#07090d] p-5 font-mono text-sm leading-6 text-[#e6edf3]">
                <code>{selectedSkill.example}</code>
              </pre>
            </div>
          </dialog>
        ) : null}
      </article>
    </Tilt3D>
  )
}
