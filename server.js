import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'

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

const allowedOrigins = new Set(
  parseOriginList(
    process.env.CORS_ALLOWED_ORIGINS ||
      'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173',
  ),
)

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

async function createServer() {
  const app = express()
  app.disable('x-powered-by')

  if (String(process.env.DJANGO_BEHIND_PROXY || '').toLowerCase() === 'true') {
    app.set('trust proxy', 1)
  }

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const origin = req.headers.origin
    if (origin && allowedOrigins.has(origin)) {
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

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'portfolio-api' })
  })

  app.get('/api/health/', (_req, res) => {
    res.json({ status: 'ok', service: 'portfolio-api' })
  })

  const handleContactPost = (req, res) => {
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

    // Stored in memory (mocked replacement for Django ORM + Gmail SMTP delivery).
    contactMessages.push({
      id: contactMessages.length + 1,
      ...data,
      created_at: new Date().toISOString(),
    })

    const smtpConfigured = Boolean(
      process.env.EMAIL_HOST_USER &&
        process.env.EMAIL_HOST_PASSWORD &&
        process.env.CONTACT_RECEIVER_EMAIL,
    )

    if (!smtpConfigured) {
      console.warn(
        `[portfolio-api] Contact submission #${contactMessages.length} stored in memory (SMTP delivery is mocked/not configured).`,
      )
    }

    return res.status(201).json({
      ok: true,
      message: smtpConfigured
        ? 'Thanks. Your message has been received.'
        : 'Thanks. Your message has been received (stored in memory; email delivery is not configured in this preview).',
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
    app.use(express.static(DIST_DIR))
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      return res.sendFile(path.resolve(DIST_DIR, 'index.html'))
    })
  } else {
    console.warn(`[portfolio-api] Build output not found at ${DIST_DIR}. Run "npm run build" first.`)
  }

  app.listen(PORT, HOST, () => {
    console.log(`[portfolio-api] Listening on http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'development'})`)
  })
}

createServer().catch((err) => {
  console.error('[portfolio-api] Failed to start server:', err)
  process.exit(1)
})
