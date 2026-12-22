import site from '../data/site'
import Container from '../components/Container'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'

export default function Projects() {
  return (
    <section id="projects" className="section" aria-labelledby="projects-heading">
      <Container>
        <SectionHeading
          id="projects-heading"
          index="03"
          eyebrow="Projects"
          title="Selected work"
          text="A selection of full-stack applications and focused web experiences. Explore each project to see its tools and available demo."
        />
        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {site.projects.map((project, index) => (
            <Reveal key={project.id} delay={index * 0.05} className={project.featured ? 'h-full lg:col-span-2' : 'h-full'}>
              <ProjectCard project={project} index={index} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
