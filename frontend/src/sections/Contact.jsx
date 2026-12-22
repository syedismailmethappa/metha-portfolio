import { Mail, MapPin } from 'lucide-react'
import site from '../data/site'
import ContactForm from '../components/ContactForm'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'
import Tilt3D from '../components/Tilt3D'

export default function Contact() {
  return (
    <section id="contact" className="section" aria-labelledby="contact-heading">
      <Container>
        <Reveal>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              id="contact-heading"
              index="05"
              eyebrow="Contact"
              title="Let's start a conversation"
              text="Have a question, project idea, or opportunity in mind? Send me a message using the console below."
            />
            <Tilt3D maxTilt={4} lift={5} className="shrink-0 rounded-[1.6rem]">
              <div className="glass flex flex-col gap-2.5 px-6 py-4 sm:flex-row sm:items-center sm:gap-6">
                <a
                  className="flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-slate-900 transition hover:text-gold-700 dark:text-[#f2ecdf] dark:hover:text-[#f4d488]"
                  href={`mailto:${site.email}`}
                >
                  <Mail size={16} aria-hidden="true" className="text-gold-700 dark:text-[#d8c08a]" />
                  {site.email}
                </a>
                <p className="flex items-center gap-2.5 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300">
                  <MapPin size={16} aria-hidden="true" className="text-gold-700 dark:text-[#d8c08a]" />
                  {site.location}
                </p>
              </div>
            </Tilt3D>
          </div>
        </Reveal>
        <Reveal delay={0.08} className="mt-10">
          <ContactForm />
        </Reveal>
      </Container>
    </section>
  )
}
