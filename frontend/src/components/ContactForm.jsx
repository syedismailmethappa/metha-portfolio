import { useState } from 'react'
import { AlertCircle, CheckCircle2, Send } from 'lucide-react'
import { normalizeErrors, postContact, validateContact } from '../services/api'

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

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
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
      setValues(EMPTY)
      setErrors({})
      setStatus({ type: 'success', text: data.message || 'Thanks. Your message has been received.' })
    } catch (error) {
      const response = error.response
      if (response?.status === 400) {
        const apiErrors = normalizeErrors(response.data)
        setErrors(apiErrors)
        setStatus({
          type: 'error',
          text: apiErrors.hp_field || 'Please correct the highlighted fields.',
        })
      } else if (response?.status === 429) {
        setStatus({ type: 'error', text: 'Too many messages were submitted recently. Please wait a moment and try again.' })
      } else if (response?.status === 503) {
        setStatus({
          type: 'error',
          text: response.data?.message || 'Email delivery is temporarily unavailable. Please try again later.',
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
    <form className="glass relative p-6 sm:p-8" onSubmit={handleSubmit} noValidate>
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
        <p className="mt-1 text-right text-xs text-slate-500 dark:text-slate-400">{values.message.length}/2000</p>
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
    </form>
  )
}
