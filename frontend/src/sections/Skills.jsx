import site from '../data/site'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import SkillCard from '../components/SkillCard'

const groups = [site.skills.frontend, site.skills.backend, site.skills.tools]

export default function Skills() {
  return (
    <section id="skills" className="section" aria-labelledby="skills-heading">
      <Container>
        <SectionHeading
          id="skills-heading"
          index="02"
          eyebrow="Skills"
          title="What I work with"
          text="Technologies I work with across the frontend, backend, and data layers. Select a skill to explore a code example."
        />
        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {groups.map((group, index) => (
            <Reveal key={group.title} delay={index * 0.06} className="h-full">
              <SkillCard group={group} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
