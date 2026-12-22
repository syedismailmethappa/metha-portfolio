import { useEffect, useRef, useState } from 'react'
import { Award, ExternalLink, Maximize2, X } from 'lucide-react'

function CertificateShowcase({ item, onOpen }) {
  const frameRef = useRef(null)
  const [imageFailed, setImageFailed] = useState(false)

  const handlePointerMove = (event) => {
    const el = frameRef.current
    if (!el || event.pointerType === 'touch') return
    const rect = el.getBoundingClientRect()
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)))
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)))
    const rx = (0.5 - py) * 11
    const ry = (px - 0.5) * 13

    el.style.setProperty('--cert-rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--cert-ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--cert-gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--cert-gy', `${(py * 100).toFixed(1)}%`)
    el.style.setProperty('--cert-glare', '1')
  }

  const handlePointerLeave = () => {
    const el = frameRef.current
    if (!el) return
    el.style.setProperty('--cert-rx', '0deg')
    el.style.setProperty('--cert-ry', '0deg')
    el.style.setProperty('--cert-glare', '0')
  }

  return (
    <div className="float3d-stage relative mt-5 flex flex-1 items-center justify-center py-2">
      <div className="float3d-shadow" aria-hidden="true" />
      <button
        ref={frameRef}
        type="button"
        data-sound="primary"
        onClick={() => onOpen(item)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Inspect ${item.title || 'certificate'} full view`}
        className="cert-showcase group relative block aspect-[768/1071] w-full max-w-[16.5rem] overflow-hidden rounded-2xl text-left focus-visible:outline-none sm:max-w-[17.5rem]"
      >
        {!imageFailed ? (
          <img
            src={item.image}
            alt={item.imageAlt || `${item.title || 'Certificate'} image`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full bg-[#f8f5ee] object-cover transition duration-500 ease-out group-hover:scale-[1.015]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#181612] to-[#0b0d12] p-6 text-center text-[#f2ecdf]">
            <Award size={28} aria-hidden="true" className="text-[#d8c08a]" />
            <p className="font-display text-lg font-semibold">{item.title}</p>
            <p className="text-xs text-[#cbb890]">{item.organization}</p>
          </div>
        )}

        {/* Dynamic interactive champagne-gold foil sheen & metallic shimmer sweep */}
        <span className="cert-foil-sheen" aria-hidden="true" />
        <span className="cert-shimmer" aria-hidden="true" />

        {/* Clean contrast scrim + inspect prompt at bottom edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-3 pt-9 text-xs font-medium text-[#f7eed7] opacity-90 transition duration-200 group-hover:opacity-100"
        >
          <span className="truncate">{item.organization || 'Certificate'}</span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#f3d48c]">
            <Maximize2 size={13} aria-hidden="true" />
            View
          </span>
        </span>
      </button>
    </div>
  )
}

export default function Timeline({ items, emptyLabel }) {
  const [activeCert, setActiveCert] = useState(null)
  const [modalImageFailed, setModalImageFailed] = useState(false)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (activeCert && dialog && !dialog.open) {
      setModalImageFailed(false)
      dialog.showModal()
    }
  }, [activeCert])

  if (!items?.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">
        {emptyLabel}
      </p>
    )
  }

  return (
    <>
      <ol className="relative flex flex-1 flex-col justify-between gap-6 border-l border-gold-500/40 pl-6">
        {items.map((item) => {
          const key = `${item.title || 'entry'}-${item.organization || ''}-${item.start || ''}`
          return (
            <li key={key} className={item.image ? 'relative flex flex-1 flex-col' : 'relative'}>
              <span
                className="absolute -left-[1.7rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-gold-600 dark:border-ink"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700 dark:text-gold-200 tabular-nums">
                {item.start || 'Date'}
                {item.end ? ` – ${item.end}` : ''}
              </p>
              <h4 className="mt-1 font-display text-xl font-semibold text-slate-950 dark:text-white">
                {item.title || 'Add a title'}
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {[item.organization, item.location].filter(Boolean).join(' · ')}
              </p>
              {item.summary ? (
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {item.summary}
                </p>
              ) : null}
              {item.image ? (
                <CertificateShowcase item={item} onOpen={setActiveCert} />
              ) : null}
            </li>
          )
        })}
      </ol>

      {activeCert ? (
        <dialog
          ref={dialogRef}
          className="cert-dialog max-h-[92vh] w-[min(36rem,calc(100%-2rem))] max-w-none overflow-y-auto rounded-2xl border border-[#c6a86b]/35 bg-[#0c0e14] p-0 text-white shadow-[0_30px_90px_rgba(0,0,0,0.88)]"
          aria-labelledby="cert-modal-title"
          onClose={() => setActiveCert(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close()
          }}
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-[#141720] px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#d8c08a] tabular-nums">
                {[activeCert.organization, activeCert.start].filter(Boolean).join(' · ')}
              </p>
              <h3 id="cert-modal-title" className="mt-1 truncate font-display text-xl font-semibold text-white sm:text-2xl">
                {activeCert.title}
              </h3>
            </div>
            <button
              type="button"
              className="icon-btn shrink-0 !border-white/15 !bg-[#1a1e28] !text-white hover:!border-[#d8b56f]"
              aria-label="Close certificate preview"
              onClick={() => dialogRef.current?.close()}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            <div className="mx-auto aspect-[768/1071] w-full max-w-[27rem] overflow-hidden rounded-xl border border-[#c6a86b]/30 bg-[#f8f5ee] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
              {!modalImageFailed ? (
                <img
                  src={activeCert.image}
                  alt={activeCert.imageAlt || `${activeCert.title || 'Certificate'} image`}
                  referrerPolicy="no-referrer"
                  onError={() => setModalImageFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#12151e] p-8 text-center text-[#f2ecdf]">
                  <Award size={36} aria-hidden="true" className="text-[#d8c08a]" />
                  <p className="font-display text-xl font-semibold">{activeCert.title}</p>
                  <p className="text-sm text-slate-300">{activeCert.organization}</p>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-300">
                {[activeCert.location, activeCert.summary].filter(Boolean).join(' · ')}
              </p>
              <a
                href={activeCert.image}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary shrink-0 !border-white/20 !bg-[#191d27] !px-4 !py-2 text-xs !text-[#f4ebd5]"
              >
                <ExternalLink size={14} aria-hidden="true" />
                Open original
              </a>
            </div>
          </div>
        </dialog>
      ) : null}
    </>
  )
}
