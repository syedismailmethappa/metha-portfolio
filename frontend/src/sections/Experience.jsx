import { Award, GraduationCap } from 'lucide-react'
import site from '../data/site'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import Tilt3D from '../components/Tilt3D'
import Timeline from '../components/Timeline'

const groups = [
  { key: 'education', label: 'Education', icon: GraduationCap, items: site.timeline.education },
  { key: 'certifications', label: 'Certifications', icon: Award, items: site.timeline.certifications },
]

export default function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-heading">
      <Container>
        <SectionHeading
          id="experience-heading"
          index="04"
          eyebrow="Education"
          title="Education and certifications"
          text={site.timeline.note}
        />
        <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
          {groups.map((group, index) => {
            const Icon = group.icon
            return (
              <Reveal key={group.key} delay={index * 0.05} className="h-full">
                <Tilt3D maxTilt={4.5} lift={7} className="h-full rounded-[1.6rem]">
                  <article className="glass flex h-full flex-col p-6 sm:p-7">
                    <div className="mb-6 flex items-center gap-3">
                      <span className="icon-btn pointer-events-none">
                        <Icon size={18} aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-2xl font-semibold text-slate-950 dark:text-white">
                        {group.label}
                      </h3>
                    </div>
                    <Timeline
                      items={group.items}
                      emptyLabel={`No ${group.label.toLowerCase()} added yet.`}
                    />
                  </article>
                </Tilt3D>
              </Reveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
