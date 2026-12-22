import { Award, GraduationCap } from 'lucide-react'
import site from '../data/site'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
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
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {groups.map((group, index) => {
            const Icon = group.icon
            return (
              <Reveal key={group.key} delay={index * 0.05}>
                <article className="glass h-full p-6 sm:p-7">
                  <div className="mb-5 flex items-center gap-3">
                    <span className="icon-btn pointer-events-none">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-2xl font-semibold">{group.label}</h3>
                  </div>
                  <Timeline items={group.items} emptyLabel={`No ${group.label.toLowerCase()} added yet.`} />
                </article>
              </Reveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
