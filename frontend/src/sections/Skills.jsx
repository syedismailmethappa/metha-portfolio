import { useEffect, useRef, useState } from 'react'
import { Brain, X } from 'lucide-react'
import Container from '../components/Container'
import SectionHeading from '../components/SectionHeading'
import SkillBrain3D from '../components/SkillBrain3D'

export default function Skills() {
  const [selectedSkillName, setSelectedSkillName] = useState('React')
  const [dialogSkill, setDialogSkill] = useState(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialogSkill && dialog && !dialog.open) {
      dialog.showModal()
    }
  }, [dialogSkill])

  return (
    <section id="skills" className="section" aria-labelledby="skills-heading">
      <Container>
        <SectionHeading
          id="skills-heading"
          index="02"
          eyebrow="Skills"
          title="What I work with"
          text="Explore every skill across my frontend, backend, and data stack in the live 3D Brain, or inspect any skill's code example."
        />

        <SkillBrain3D
          selectedSkillName={selectedSkillName}
          onSelectSkillExternal={(skill) => setSelectedSkillName(skill.name)}
          onOpenSkillCode={(skill) => setDialogSkill(skill)}
        />

        {dialogSkill ? (
          <dialog
            ref={dialogRef}
            className="skill-code-dialog max-h-[90vh] overflow-y-auto rounded-2xl border border-[#c6a86b]/30 bg-[#0d1016] p-0 text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            aria-labelledby="skill-code-title"
            aria-describedby="skill-code-description"
            onClose={() => setDialogSkill(null)}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.close()
            }}
          >
            <div className="border-b border-white/10 bg-[#141821] px-6 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-medium text-[#d8c08a]">
                    {dialogSkill.language}
                  </p>
                  <h3 id="skill-code-title" className="mt-1 font-display text-2xl font-semibold">
                    {dialogSkill.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary h-10 !border-white/15 !bg-[#1a1e28] px-3 py-2 text-xs !text-[#f2ecdf]"
                    onClick={() => {
                      setSelectedSkillName(dialogSkill.name)
                      dialogRef.current?.close()
                      document.getElementById('skill-brain-3d')?.scrollIntoView({
                        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                          ? 'auto'
                          : 'smooth',
                        block: 'center',
                      })
                    }}
                  >
                    <Brain size={14} aria-hidden="true" />
                    <span>View in 3D Brain</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn shrink-0 !border-white/15 !bg-[#1a1e28] !text-white"
                    aria-label={`Close ${dialogSkill.name} code example`}
                    onClick={() => dialogRef.current?.close()}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p id="skill-code-description" className="mt-1.5 text-sm text-slate-300">
                Quick code snippet.
              </p>
            </div>
            <div className="p-6 sm:p-7">
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-[#07090d] p-5 font-mono text-sm leading-6 text-[#e6edf3]">
                <code>{dialogSkill.example}</code>
              </pre>
            </div>
          </dialog>
        ) : null}
      </Container>
    </section>
  )
}
