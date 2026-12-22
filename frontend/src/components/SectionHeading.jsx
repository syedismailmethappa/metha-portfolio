export default function SectionHeading({ id, index, eyebrow, title, text }) {
  return (
    <div className="max-w-2xl">
      <p className="font-mono text-xs font-medium tracking-[0.2em] text-gold-700 dark:text-[#d8c08a]">
        {index}. {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 font-display text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
      >
        {title}
      </h2>
      {text ? (
        <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-400">{text}</p>
      ) : null}
    </div>
  )
}
