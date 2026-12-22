import About from '../sections/About'
import Contact from '../sections/Contact'
import Experience from '../sections/Experience'
import Hero from '../sections/Hero'
import Projects from '../sections/Projects'
import Skills from '../sections/Skills'

export default function Home({ entered, onEnter, onReturnToKeyboard }) {
  return (
    <>
      <Hero
        entered={entered}
        onEnter={onEnter}
        onReturnToKeyboard={onReturnToKeyboard}
      />
      {entered ? (
        <>
          <About />
          <Skills />
          <Projects />
          <Experience />
          <Contact />
        </>
      ) : null}
    </>
  )
}
