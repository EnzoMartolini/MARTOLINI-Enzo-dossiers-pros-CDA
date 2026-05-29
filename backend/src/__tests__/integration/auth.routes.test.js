import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: {
    get: vi.fn(),
    set: vi.fn(),
    incr: vi.fn(),
    expire: vi.fn(),
    del: vi.fn(),
    on: vi.fn(),
  },
}))

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn(), compare: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import { redis } from '../../lib/redis.js'
import bcrypt from 'bcrypt'
import app from '../../app.js'
import request from 'supertest'

const fakeUser = { id: 1, username: 'testuser', mail: 'test@test.com', password: 'hashed', role: 'PLAYER' }

beforeEach(() => vi.clearAllMocks())

describe('POST /api/auth/register', () => {
  it('201 — crée un compte et retourne un accessToken', async () => {
    prisma.user.findFirst.mockResolvedValue(null)
    bcrypt.hash.mockResolvedValue('hashed')
    prisma.user.create.mockResolvedValue(fakeUser)
    redis.set.mockResolvedValue('OK')

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', email: 'test@test.com', password: 'Password123' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('accessToken')
    expect(res.body.user).not.toHaveProperty('password')
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'testuser' })

    expect(res.status).toBe(400)
  })

  it('409 — username ou email déjà pris', async () => {
    prisma.user.findFirst.mockResolvedValue(fakeUser)

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', email: 'test@test.com', password: 'Password123' })

    expect(res.status).toBe(409)
  })
})

describe('POST /api/auth/login', () => {
  it('200 — connexion réussie avec token', async () => {
    redis.incr.mockResolvedValue(1)
    redis.expire.mockResolvedValue(1)
    redis.del.mockResolvedValue(1)
    redis.set.mockResolvedValue('OK')
    prisma.user.findUnique.mockResolvedValue(fakeUser)
    bcrypt.compare.mockResolvedValue(true)

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'Password123' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('accessToken')
  })

  it('401 — identifiants invalides (message générique OWASP RG-007)', async () => {
    redis.incr.mockResolvedValue(1)
    redis.expire.mockResolvedValue(1)
    prisma.user.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@test.com', password: 'wrong' })

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('Identifiants invalides')
  })

  it('429 — trop de tentatives (rate limiting)', async () => {
    redis.incr.mockResolvedValue(6)

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'wrong' })

    expect(res.status).toBe(429)
  })
})

describe('POST /api/auth/refresh', () => {
  it('401 — sans cookie refresh token', async () => {
    const res = await request(app).post('/api/auth/refresh')

    expect(res.status).toBe(401)
  })
})

describe('POST /api/auth/logout', () => {
  it('200 — déconnexion réussie', async () => {
    redis.del.mockResolvedValue(1)

    const res = await request(app).post('/api/auth/logout')

    expect(res.status).toBe(200)
  })
})
