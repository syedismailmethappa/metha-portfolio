import { Mail, MapPin } from 'lucide-react'
import site from '../data/site'
import ContactForm from '../components/ContactForm'
import Container from '../components/Container'
import Reveal from '../components/Reveal'
import SectionHeading from '../components/SectionHeading'

export default function Contact() {
  return (
    <section id="contact" className="section" aria-labelledby="contact-heading">
      <Container>
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <div>
              <SectionHeading
                id="contact-heading"
                index="05"
                eyebrow="Contact"
                title="Let's start a conversation"
                text="Have a question, project idea, or opportunity in mind? Send me a message using the form."
              />
              <div className="glass mt-8 space-y-4 p-6">
                <a className="flex items-center gap-3 font-medium" href={`mailto:${site.email}`}>
                  <Mail size={18} aria-hidden="true" className="text-gold-700 dark:text-gold-200" />
                  {site.email}
                </a>
                <p className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <MapPin size={18} aria-hidden="true" className="text-gold-700 dark:text-gold-200" />
                  {site.location}
                </p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <ContactForm />
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
