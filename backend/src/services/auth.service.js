import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const RATE_LIMIT_MAX = 5
const RATE_LIMIT_TTL = 900   // 15 minutes
const REFRESH_TTL = 604800   // 7 jours

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex')

const makeAccessToken = (user) =>
  jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  )

const makeRefreshToken = (userId) =>
  jwt.sign({ id: userId }, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' })

const saveRefreshToken = async (userId, token) => {
  await redis.set(`auth:refresh:${userId}`, hashToken(token), 'EX', REFRESH_TTL)
}

const omitPassword = ({ password, ...rest }) => rest

// ── Register ──────────────────────────────────────────────────────────────────

export const registerService = async ({ username, email, password }) => {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { mail: email }] },
  })

  if (existing) {
    const message = existing.username === username
      ? 'Ce pseudo est déjà pris'
      : 'Cet email est déjà utilisé'
    throw Object.assign(new Error(message), { status: 409 })
  }

  const hashed = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { username, mail: email, password: hashed },
  })

  const safe = omitPassword(user)
  const accessToken = makeAccessToken(safe)
  const refreshToken = makeRefreshToken(user.id)
  await saveRefreshToken(user.id, refreshToken)

  return { accessToken, refreshToken, user: safe }
}

// ── Login ─────────────────────────────────────────────────────────────────────

export const loginService = async ({ email, password, ip }) => {
  // Rate limiting (RG-007 : message générique — ne révèle pas quel champ est incorrect)
  const rateLimitKey = `auth:ratelimit:${ip}`
  const attempts = await redis.incr(rateLimitKey)
  if (attempts === 1) await redis.expire(rateLimitKey, RATE_LIMIT_TTL)
  if (attempts > RATE_LIMIT_MAX) {
    throw Object.assign(
      new Error('Trop de tentatives. Réessayez dans 15 minutes.'),
      { status: 429 }
    )
  }

  const user = await prisma.user.findUnique({ where: { mail: email } })
  const valid = user && await bcrypt.compare(password, user.password)

  if (!user || !valid) {
    throw Object.assign(new Error('Identifiants invalides'), { status: 401 })
  }

  await redis.del(rateLimitKey) // réinitialise le compteur après succès

  const safe = omitPassword(user)
  const accessToken = makeAccessToken(safe)
  const refreshToken = makeRefreshToken(user.id)
  await saveRefreshToken(user.id, refreshToken)

  return { accessToken, refreshToken, user: safe }
}

// ── Refresh ───────────────────────────────────────────────────────────────────

export const refreshService = async (token) => {
  if (!token) {
    throw Object.assign(new Error('Non authentifié'), { status: 401 })
  }

  let payload
  try {
    payload = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
  } catch {
    throw Object.assign(new Error('Token invalide'), { status: 401 })
  }

  const stored = await redis.get(`auth:refresh:${payload.id}`)
  if (!stored || stored !== hashToken(token)) {
    throw Object.assign(new Error('Session expirée'), { status: 401 })
  }

  const user = await prisma.user.findUnique({ where: { id: payload.id } })
  if (!user) {
    throw Object.assign(new Error('Utilisateur introuvable'), { status: 401 })
  }

  const safe = omitPassword(user)
  const accessToken = makeAccessToken(safe)

  return { accessToken, user: safe }
}

// ── Logout ────────────────────────────────────────────────────────────────────

export const logoutService = async (token) => {
  if (!token) return
  try {
    const { id } = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
    await redis.del(`auth:refresh:${id}`)
  } catch { /* token déjà invalide, rien à faire */ }
}
