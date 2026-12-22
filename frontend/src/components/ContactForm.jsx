import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Mail, Send } from 'lucide-react'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import useWebGL from '../hooks/useWebGL'
import { SceneBoundary } from './OrbFallback'
import { playKeyClick } from './workstation/sound'
import { normalizeErrors, postContact, validateContact } from '../services/api'

const ContactDevice3D = lazy(() => import('./ContactDevice3D'))

const EMPTY = {
  name: '',
  email: '',
  subject: '',
  message: '',
  hp_field: '',
}

function Field({ id, label, error, children }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label} <span className="text-rose-500" aria-hidden="true">*</span>
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function DeviceFallback({ formState }) {
  const pct = Math.round(formState.completeness * 100)
  return (
    <div className="flex h-full min-h-[20rem] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-xs rounded-2xl border border-[#c6a86b]/35 bg-[#0b0e14] p-5 text-left shadow-[0_24px_48px_-18px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.14em] text-[#e5c47c]">
          <span>{formState.statusType === 'success' ? 'MESSAGE SENT' : 'STUDIO MAIL'}</span>
          <span className="font-mono tabular-nums text-[#a8a293]">{pct}%</span>
        </div>
        <div className="mt-4 space-y-2 text-xs">
          <p className="truncate text-[#e6dfd1]">
            <span className="mr-2 font-mono text-[#c6a86b]/80">FROM</span>
            {formState.name.trim() || '—'}
          </p>
          <p className="truncate text-[#cbd5e1]">
            <span className="mr-2 font-mono text-[#c6a86b]/80">SUBJ</span>
            {formState.subject.trim() || '—'}
          </p>
        </div>
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              formState.statusType === 'success'
                ? 'bg-emerald-400'
                : formState.statusType === 'error'
                  ? 'bg-rose-400'
                  : 'bg-[#e5c47c]'
            }`}
            style={{ width: `${formState.statusType === 'success' ? 100 : Math.max(6, pct)}%` }}
          />
        </div>
        <div className="mt-4 flex items-center gap-2 text-[11px] text-[#a8a293]">
          <Mail size={13} aria-hidden="true" className="text-[#c6a86b]" />
          <span>Direct message preview</span>
        </div>
      </div>
    </div>
  )
}

export default function ContactForm() {
  const formRef = useRef(null)
  const stageRef = useRef(null)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [stageVisible, setStageVisible] = useState(false)
  const [flightTrigger, setFlightTrigger] = useState(0)

  const reduce = usePrefersReducedMotion()
  const webgl = useWebGL()
  const show3d = webgl && !reduce

  // Mount the 3D WebGL pigeon diorama only once the contact section approaches the viewport.
  useEffect(() => {
    const el = stageRef.current
    if (!el || !show3d) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      setStageVisible(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStageVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '420px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [show3d])

  const completeness = useMemo(() => {
    let score = 0
    if (values.name.trim().length >= 2) score += 0.25
    if (values.email.trim().includes('@')) score += 0.25
    if (values.subject.trim().length >= 2) score += 0.25
    if (values.message.trim().length >= 6) score += 0.25
    return score
  }, [values])

  const formState = useMemo(
    () => ({
      name: values.name,
      email: values.email,
      subject: values.subject,
      message: values.message,
      statusType: status?.type || null,
      submitting,
      completeness,
    }),
    [completeness, status?.type, submitting, values.email, values.message, values.name, values.subject],
  )

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  const handleTestFlight = () => {
    playKeyClick({ isEnter: false })
    setFlightTrigger((n) => n + 1)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateContact(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setStatus({ type: 'error', text: 'Please correct the highlighted fields.' })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      const data = await postContact({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
        hp_field: values.hp_field,
      })
      try {
        playKeyClick({ isEnter: true })
      } catch {
        // Audio confirmation is optional and must never trigger an error state.
      }
      setValues(EMPTY)
      setErrors({})
      setStatus({ type: 'success', text: data?.message || 'Thanks. Your message has been sent.' })
    } catch (error) {
      const response = error?.response
      const serverMessage =
        response?.data && typeof response.data === 'object' && typeof response.data.message === 'string'
          ? response.data.message
          : null

      if (response?.status === 400) {
        const apiErrors = normalizeErrors(response.data)
        setErrors(apiErrors)
        setStatus({
          type: 'error',
          text: apiErrors.hp_field || 'Please correct the highlighted fields.',
        })
      } else if (response?.status === 429) {
        setStatus({
          type: 'error',
          text: serverMessage || 'Too many messages were submitted recently. Please wait a moment and try again.',
        })
      } else if (response?.status === 404 || response?.status === 405) {
        setStatus({
          type: 'error',
          text: 'The contact API endpoint was not found on this deployment. Please re-publish the app or email me directly.',
        })
      } else if (response?.status === 503) {
        setStatus({
          type: 'error',
          text: serverMessage || 'Email delivery is temporarily unavailable. Please try again later.',
        })
      } else if (serverMessage) {
        setStatus({ type: 'error', text: serverMessage })
      } else if (error?.code === 'ECONNABORTED') {
        setStatus({
          type: 'error',
          text: 'The mail server took too long to respond. Please try again in a moment.',
        })
      } else {
        setStatus({
          type: 'error',
          text: 'Your message could not be sent right now. Please try again later or email me directly.',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form ref={formRef} className="glass relative overflow-hidden" onSubmit={handleSubmit} noValidate>
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="hp_field">Fax</label>
        <input
          id="hp_field"
          name="hp_field"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.hp_field}
          onChange={update}
        />
      </div>

      <div className="grid grid-cols-1 items-stretch lg:grid-cols-[0.98fr_1.02fr]">
        {/* Realistic 3D carrier pigeon delivering a wax-sealed scroll to a desktop computer */}
        <div
          ref={stageRef}
          className="relative flex min-h-[22rem] flex-col border-b border-stone-200/80 bg-[radial-gradient(ellipse_at_50%_38%,rgba(198,168,107,0.22),rgba(17,20,28,0.98)_62%,#080a0f_100%)] lg:min-h-[30rem] lg:border-b-0 lg:border-r lg:border-[#c6a86b]/20"
        >
          <div className="flex items-center justify-between px-6 pt-5 text-xs text-[#d8c08a]/85">
            <span>
              {status?.type === 'success'
                ? 'Delivered!'
                : status?.type === 'error'
                  ? 'Pigeon fainted!'
                  : 'Carrier Pigeon Mail'}
            </span>
            {show3d ? (
              <button
                type="button"
                onClick={handleTestFlight}
                className="rounded-lg border border-[#c6a86b]/35 bg-[#12151e]/85 px-3 py-1 text-[11px] font-medium text-[#f2e2bc] transition hover:border-[#e5c47c] hover:text-white"
              >
                {status?.type === 'error' ? 'Revive pigeon' : 'Preview flight'}
              </button>
            ) : (
              <span className="font-mono tabular-nums text-[#cfc7b6]/75">
                {status?.type === 'success' ? 'Sent' : `${Math.round(completeness * 100)}% ready`}
              </span>
            )}
          </div>

          <div className="relative flex-1">
            <SceneBoundary fallback={<DeviceFallback formState={formState} />}>
              {show3d && stageVisible ? (
                <Suspense fallback={<DeviceFallback formState={formState} />}>
                  <ContactDevice3D formState={formState} flightTrigger={flightTrigger} />
                </Suspense>
              ) : (
                <DeviceFallback formState={formState} />
              )}
            </SceneBoundary>
          </div>

          <p className="pointer-events-none px-6 pb-5 text-center text-xs text-[#b8b0a0]/80">
            {status?.type === 'error'
              ? 'Oops, send failed — click to revive the pigeon or fix fields'
              : status?.type === 'success'
                ? 'Message delivered! Click the courier or pigeon to replay'
                : 'Drag to rotate · Click the man or pigeon to send the scroll to the computer'}
          </p>
        </div>

        {/* Form controls */}
        <div className="p-6 sm:p-8 lg:p-9">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="name" label="Name" error={errors.name}>
              <input
                id="name"
                name="name"
                className="field"
                autoComplete="name"
                maxLength={100}
                value={values.name}
                onChange={update}
                aria-required="true"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
            </Field>
            <Field id="email" label="Email" error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                className="field"
                autoComplete="email"
                maxLength={254}
                value={values.email}
                onChange={update}
                aria-required="true"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
            </Field>
          </div>

          <div className="mt-5">
            <Field id="subject" label="Subject" error={errors.subject}>
              <input
                id="subject"
                name="subject"
                className="field"
                autoComplete="off"
                maxLength={150}
                value={values.subject}
                onChange={update}
                aria-required="true"
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? 'subject-error' : undefined}
              />
            </Field>
          </div>

          <div className="mt-5">
            <Field id="message" label="Message" error={errors.message}>
              <textarea
                id="message"
                name="message"
                className="field min-h-36 resize-y"
                maxLength={2000}
                value={values.message}
                onChange={update}
                aria-required="true"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'message-error' : undefined}
              />
            </Field>
            <p className="mt-1 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {values.message.length}/2000
            </p>
          </div>

          {status ? (
            <div
              className={`mt-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${
                status.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/10 text-rose-800 dark:text-rose-200'
              }`}
              role={status.type === 'error' ? 'alert' : 'status'}
            >
              {status.type === 'success' ? (
                <CheckCircle2 size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              )}
              <p>{status.text}</p>
            </div>
          ) : null}

          <button type="submit" className="btn btn-primary mt-6" disabled={submitting}>
            <Send size={16} aria-hidden="true" />
            {submitting ? 'Sending...' : 'Send message'}
          </button>
        </div>
      </div>
    </form>
  )
}
