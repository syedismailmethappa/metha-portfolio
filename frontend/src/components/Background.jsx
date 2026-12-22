import ParticleField from './ParticleField'

export default function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[linear-gradient(to_right,rgba(198,168,107,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(198,168,107,0.045)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]">
      <div className="absolute -left-24 top-[-6rem] h-80 w-80 rounded-full bg-gold-500/10 blur-3xl dark:bg-gold-500/10" />
      <div className="absolute right-[-4rem] top-0 h-96 w-96 rounded-full bg-gold-300/10 blur-3xl dark:bg-gold-300/10" />
      <div className="absolute bottom-[-4rem] left-1/3 h-80 w-80 rounded-full bg-gold-700/10 blur-3xl dark:bg-gold-700/15" />
      <ParticleField />
    </div>
  )
}
