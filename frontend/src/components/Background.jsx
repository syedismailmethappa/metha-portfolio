import ParticleField from './ParticleField'

export default function Background() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f3efe7] dark:bg-[#08090d]"
      style={{ contain: 'strict' }}
    >
      <div className="studio-bg-grid absolute inset-0" />
      <div className="studio-perspective-floor" />
      <div
        className="absolute -left-24 top-[-6rem] h-[30rem] w-[30rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(198, 168, 107, 0.14) 0%, rgba(198, 168, 107, 0) 70%)',
        }}
      />
      <div
        className="absolute right-[-6rem] top-1/4 h-[34rem] w-[34rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(94, 200, 255, 0.1) 0%, rgba(94, 200, 255, 0) 70%)',
        }}
      />
      <div
        className="absolute bottom-[-6rem] left-1/3 h-[26rem] w-[26rem] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(142, 109, 57, 0.14) 0%, rgba(142, 109, 57, 0) 70%)',
        }}
      />
      <ParticleField />
    </div>
  )
}
