import axios from 'axios'

/**
 * Public API client.
 * VITE_API_URL is an origin such as https://api.example.com.
 * Leave it empty in local dev so requests go through the Vite proxy.
 * Never put Django secrets in frontend environment variables.
 */
export const api = axios.create({
  baseURL: String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, ''),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

export function validateContact(values) {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const subject = values.subject.trim()
  const message = values.message.trim()

  if (name.length < 2 || !/\p{L}/u.test(name)) {
    errors.name = 'Please enter your name.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.'
  }
  if (subject.length < 3) {
    errors.subject = 'Please enter a subject of at least 3 characters.'
  }
  if (message.length < 10) {
    errors.message = 'Please enter a message of at least 10 characters.'
  } else if (message.length > 2000) {
    errors.message = 'Please keep the message under 2000 characters.'
  } else if (new Set(message.replace(/\s/g, '')).size < 3) {
    errors.message = 'Please write a slightly more detailed message.'
  }

  return errors
}

export function normalizeErrors(data) {
  const source = data && typeof data === 'object' ? data.errors || data : {}
  const errors = {}
  Object.entries(source).forEach(([key, value]) => {
    if (key === 'ok' || key === 'message' || key === 'status') return
    errors[key] = Array.isArray(value) ? value.join(' ') : String(value)
  })
  return errors
}

export async function postContact(payload) {
  const { data } = await api.post('/api/contact/', payload)
  return data
}
