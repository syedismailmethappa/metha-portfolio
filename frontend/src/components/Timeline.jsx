export default function Timeline({ items, emptyLabel }) {
  if (!items?.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">
        {emptyLabel}
      </p>
    )
  }

  return (
    <ol className="relative space-y-6 border-l border-gold-500/40 pl-6">
      {items.map((item) => {
        const key = `${item.title || 'entry'}-${item.organization || ''}-${item.start || ''}`
        return (
          <li key={key} className="relative">
            <span className="absolute -left-[1.7rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-gold-600 dark:border-ink" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700 dark:text-gold-200">
              {item.start || 'Date'}
              {item.end ? ` – ${item.end}` : ''}
            </p>
            <h4 className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
              {item.title || 'Add a title'}
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {[item.organization, item.location].filter(Boolean).join(' · ')}
            </p>
            {item.summary ? <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.summary}</p> : null}
            {item.image ? (
              <a
                className="mt-4 block overflow-hidden rounded-xl border border-slate-200 bg-black/5 p-2 dark:border-white/10 dark:bg-black/20"
                href={item.image}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${item.title || 'certificate'} image in a new tab`}
              >
                <img
                  className="mx-auto max-h-80 w-full object-contain"
                  src={item.image}
                  alt={item.imageAlt || `${item.title || 'Certificate'} image`}
                  loading="lazy"
                />
              </a>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
