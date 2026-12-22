import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import nodemailer from 'nodemailer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3000
const HOST = '0.0.0.0'
const IS_PROD = process.env.NODE_ENV === 'production'
const FRONTEND_DIR = path.resolve(__dirname, 'frontend')
const DIST_DIR = path.resolve(FRONTEND_DIR, 'dist')

// In-memory mock store replacing Django SQLite/PostgreSQL ContactMessage model.
// Data is ephemeral and resets when the container restarts or sleeps.
const contactMessages = []

// In-memory per-IP rate limiter matching Django AnonRateThrottle ('contact').
const RATE_LIMIT_MAX = IS_PROD ? 5 : 30
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const rateBuckets = new Map()

function isRateLimited(ip) {
  const now = Date.now()
  const cutoff = now - RATE_LIMIT_WINDOW_MS
  const existing = (rateBuckets.get(ip) || []).filter((ts) => ts > cutoff)

  if (existing.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, existing)
    return true
  }

  existing.push(now)
  rateBuckets.set(ip, existing)

  // Periodically prune stale buckets to bound memory usage.
  if (rateBuckets.size > 5000) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff)
      if (fresh.length === 0) rateBuckets.delete(key)
      else rateBuckets.set(key, fresh)
    }
  }

  return false
}

function parseOriginList(raw) {
  if (!raw) return []
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const rawDefaultOrigins = IS_PROD
  ? ''
  : 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173'
const allowedOrigins = new Set(
  [
    ...parseOriginList(process.env.CORS_ALLOWED_ORIGINS || rawDefaultOrigins),
    ...parseOriginList(process.env.APP_URL || ''),
  ].map((origin) => origin.replace(/\/+$/, '')),
)

function isAllowedOrigin(origin, req) {
  if (!origin) return false
  const normalized = origin.replace(/\/+$/, '')
  if (allowedOrigins.has(normalized)) return true
  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase()
    return Boolean(reqHost && parsed.host.toLowerCase() === reqHost)
  } catch {
    return false
  }
}

function validateContactPayload(body) {
  const source = body && typeof body === 'object' ? body : {}
  const errors = {}

  const rawHp = typeof source.hp_field === 'string' ? source.hp_field : ''
  if (rawHp.trim()) {
    errors.hp_field = ['This message could not be sent.']
  }

  const rawName = typeof source.name === 'string' ? source.name : ''
  const name = rawName.trim().replace(/\s+/g, ' ')
  if (!name) {
    errors.name = ['This field is required.']
  } else if (name.length > 100) {
    errors.name = ['Ensure this field has no more than 100 characters.']
  } else if (name.length < 2 || !/\p{L}/u.test(name)) {
    errors.name = ['Please enter your name.']
  }

  const rawEmail = typeof source.email === 'string' ? source.email : ''
  const email = rawEmail.trim().toLowerCase()
  if (!email) {
    errors.email = ['This field is required.']
  } else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ['Please enter a valid email address.']
  }

  const rawSubject = typeof source.subject === 'string' ? source.subject : ''
  const subject = rawSubject.trim().replace(/\s+/g, ' ')
  if (!subject) {
    errors.subject = ['This field is required.']
  } else if (subject.length > 150) {
    errors.subject = ['Ensure this field has no more than 150 characters.']
  } else if (subject.length < 3) {
    errors.subject = ['Please enter a subject of at least 3 characters.']
  }

  const rawMessage = typeof source.message === 'string' ? source.message : ''
  const message = rawMessage.trim()
  if (!message) {
    errors.message = ['This field is required.']
  } else if (message.length < 10) {
    errors.message = ['Please enter a message of at least 10 characters.']
  } else if (message.length > 2000) {
    errors.message = ['Please keep the message under 2000 characters.']
  } else {
    const compact = message.replace(/\s+/g, '')
    if (compact && new Set(compact).size < 3) {
      errors.message = ['Please write a slightly more detailed message.']
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, subject, message },
  }
}

function parseBoolEnv(raw, defaultValue = true) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return defaultValue
  return /^(1|true|yes|on)$/i.test(String(raw).trim())
}

function stripHeaderBreaks(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim()
}

function getSmtpConfig() {
  const user = (process.env.EMAIL_HOST_USER || '').trim()
  const pass = (process.env.EMAIL_HOST_PASSWORD || '').trim()
  const receiver = (process.env.CONTACT_RECEIVER_EMAIL || '').trim()
  const host = (process.env.EMAIL_HOST || 'smtp.gmail.com').trim()
  const port = Number(process.env.EMAIL_PORT) || 587
  const useTls = parseBoolEnv(process.env.EMAIL_USE_TLS, true)
  const timeoutSec = Number(process.env.EMAIL_TIMEOUT) || 15
  return {
    configured: Boolean(user && pass && receiver),
    host,
    port,
    useTls,
    timeoutMs: Math.max(3, Math.min(timeoutSec, 60)) * 1000,
    user,
    pass,
    receiver,
  }
}

async function sendContactEmail(data, smtp) {
  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    requireTLS: smtp.useTls && smtp.port !== 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    connectionTimeout: smtp.timeoutMs,
    greetingTimeout: smtp.timeoutMs,
    socketTimeout: smtp.timeoutMs,
  })

  const safeName = stripHeaderBreaks(data.name)
  const safeEmail = stripHeaderBreaks(data.email)
  const safeSubject = stripHeaderBreaks(data.subject)

  const info = await transporter.sendMail({
    from: smtp.user,
    to: smtp.receiver,
    replyTo: safeEmail,
    subject: `Portfolio contact: ${safeSubject}`,
    text:
      `Name: ${safeName}\n` +
      `Email: ${safeEmail}\n` +
      `Subject: ${safeSubject}\n\n` +
      `${data.message}`,
  })

  if (!info || !Array.isArray(info.accepted) || info.accepted.length < 1) {
    throw new Error('SMTP server did not accept the recipient.')
  }
}

async function createServer() {
  const app = express()
  app.disable('x-powered-by')

  if (
    IS_PROD ||
    parseBoolEnv(process.env.TRUST_PROXY, false) ||
    parseBoolEnv(process.env.DJANGO_BEHIND_PROXY, false)
  ) {
    app.set('trust proxy', 1)
  }

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    const origin = req.headers.origin
    if (origin && isAllowedOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept')
    }
    if (req.method === 'OPTIONS' && req.path.startsWith('/api/')) {
      return res.sendStatus(204)
    }
    return next()
  })

  app.use(express.json({ limit: '64kb' }))

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ ok: false, message: 'Invalid JSON payload.' })
    }
    return next(err)
  })

  const handleHealth = (_req, res) => {
    const smtp = getSmtpConfig()
    res.setHeader('Cache-Control', 'no-store')
    res.json({
      status: 'ok',
      service: 'portfolio-api',
      emailConfigured: smtp.configured,
    })
  }

  app.get(['/api/health', '/api/health/', '/api/healthz'], handleHealth)

  const handleContactPost = async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown'
    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        ok: false,
        message: 'Too many messages were submitted recently. Please wait a moment and try again.',
      })
    }

    const { valid, errors, data } = validateContactPayload(req.body)
    if (!valid) {
      return res.status(400).json({ ok: false, errors })
    }

    const smtp = getSmtpConfig()
    if (!smtp.configured) {
      console.error('[portfolio-api] SMTP email settings are incomplete; contact email was not sent.')
      return res.status(503).json({
        ok: false,
        message: 'Email delivery is not configured yet. Please email me directly or try again later.',
      })
    }

    try {
      await sendContactEmail(data, smtp)
    } catch (error) {
      const code = error && typeof error === 'object' ? String(error.code || error.name || 'UnknownError') : 'UnknownError'
      const responseCode = error && typeof error === 'object' && error.responseCode ? Number(error.responseCode) : 0
      console.error(
        `[portfolio-api] Unable to deliver contact email via SMTP (${code}${responseCode ? `/${responseCode}` : ''}).`,
      )
      const isAuthError = code === 'EAUTH' || responseCode === 535 || responseCode === 534
      const isConnError =
        code === 'ETIMEDOUT' ||
        code === 'ECONNECTION' ||
        code === 'ECONNREFUSED' ||
        code === 'ESOCKET' ||
        code === 'EDNS'
      const message = isAuthError
        ? 'Mail server authentication failed. Please check EMAIL_HOST_USER and use a Gmail App Password.'
        : isConnError
          ? 'Could not connect to the mail server. Please verify EMAIL_HOST, EMAIL_PORT, and EMAIL_USE_TLS.'
          : 'We could not deliver your message right now. Please try again later.'
      return res.status(503).json({
        ok: false,
        message,
      })
    }

    contactMessages.push({
      id: contactMessages.length + 1,
      ...data,
      created_at: new Date().toISOString(),
    })

    return res.status(201).json({
      ok: true,
      message: 'Thanks. Your message has been sent.',
    })
  }

  app
    .route(['/api/contact', '/api/contact/'])
    .post(handleContactPost)
    .all((_req, res) => {
      res.status(405).json({ ok: false, message: 'Method not allowed.' })
    })

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, message: 'Not found.' })
  })

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      configFile: path.resolve(FRONTEND_DIR, 'vite.config.js'),
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
      },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else if (fs.existsSync(DIST_DIR)) {
    app.use(
      '/assets',
      express.static(path.resolve(DIST_DIR, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: true,
      }),
    )
    app.use(
      express.static(DIST_DIR, {
        index: false,
        maxAge: '1h',
      }),
    )
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      if (path.extname(req.path)) {
        return res.status(404).type('text/plain').send('Not found.')
      }
      res.setHeader('Cache-Control', 'no-cache')
      return res.sendFile(path.resolve(DIST_DIR, 'index.html'))
    })
  } else {
    console.warn(`[portfolio-api] Build output not found at ${DIST_DIR}. Run "npm run build" first.`)
  }

  app.use((err, req, res, _next) => {
    const code = err && typeof err === 'object' ? err.code || err.name : 'UnknownError'
    console.error(`[portfolio-api] Unhandled server error (${code}).`)
    if (res.headersSent) return
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ ok: false, message: 'Internal server error.' })
      return
    }
    res.status(500).type('text/plain').send('Internal server error.')
  })

  const server = app.listen(PORT, HOST, () => {
    const smtp = getSmtpConfig()
    console.log(
      `[portfolio-api] Listening on http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'development'}, smtpConfigured=${smtp.configured})`,
    )
  })

  const shutdown = (signal) => {
    console.log(`[portfolio-api] Received ${signal}, shutting down gracefully...`)
    server.close(() => {
      process.exit(0)
    })
    setTimeout(() => process.exit(0), 10000).unref()
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

createServer().catch((err) => {
  console.error('[portfolio-api] Failed to start server:', err)
  process.exit(1)
})
