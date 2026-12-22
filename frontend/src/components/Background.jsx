import ParticleField from './ParticleField'

export default function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f3efe7] dark:bg-[#08090d]">
      <div className="studio-bg-grid absolute inset-0" />
      <div className="studio-perspective-floor" />
      <div className="absolute -left-24 top-[-6rem] h-96 w-96 rounded-full bg-[#c6a86b]/12 blur-3xl dark:bg-[#c6a86b]/10" />
      <div className="absolute right-[-6rem] top-1/4 h-[28rem] w-[28rem] rounded-full bg-[#5ec8ff]/8 blur-3xl dark:bg-[#5ec8ff]/8" />
      <div className="absolute bottom-[-6rem] left-1/3 h-80 w-80 rounded-full bg-[#8e6d39]/12 blur-3xl dark:bg-[#8e6d39]/14" />
      <ParticleField />
    </div>
  )
}
