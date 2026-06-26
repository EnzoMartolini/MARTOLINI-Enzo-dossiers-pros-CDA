import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────
// Doivent être déclarés AVANT tout import de app

const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockRedis = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue(null),
  del: jest.fn().mockResolvedValue(1),
  incr: jest.fn().mockResolvedValue(1),
  expire: jest.fn().mockResolvedValue(1),
  on: jest.fn(),
}

const mockBcrypt = {
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn().mockResolvedValue(true),
}

const mockJwt = {
  sign: jest.fn().mockReturnValue('fake_access_token'),
  verify: jest.fn().mockReturnValue({ id: 1 }),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { user: mockPrismaUser },
}))

jest.unstable_mockModule('../../lib/redis.js', () => ({
  redis: mockRedis,
}))

jest.unstable_mockModule('bcrypt', () => ({
  default: mockBcrypt,
}))

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: mockJwt,
}))

// ── Import app + supertest après tous les mocks ────────────────────────────────

const { default: app }     = await import('../../app.js')
const { default: request } = await import('supertest')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const fakeUser = {
  id: 1,
  username: 'kaelthas',
  mail: 'kaelthas@riftarena.gg',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/register
// ══════════════════════════════════════════════════════════════════════════════

describe('POST /api/auth/register', () => {
  it('201 — crée le compte et retourne accessToken + user', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(null)
    mockPrismaUser.create.mockResolvedValue(fakeUser)

    const res = await request(app).post('/api/auth/register').send({
      username: 'kaelthas',
      email: 'kaelthas@riftarena.gg',
      password: 'SecurePass1!',
    })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('accessToken')
    expect(res.body.user).not.toHaveProperty('password')
    expect(res.body.user.username).toBe('kaelthas')
  })

  it('400 — champs manquants (pas d\'email)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'kaelthas',
      password: 'SecurePass1!',
    })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })

  it('409 — doublon (username ou email déjà pris)', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser) // conflit sur username

    const res = await request(app).post('/api/auth/register').send({
      username: 'kaelthas',
      email: 'autre@riftarena.gg',
      password: 'SecurePass1!',
    })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/déjà pris|déjà utilisé/)
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/login
// ══════════════════════════════════════════════════════════════════════════════

describe('POST /api/auth/login', () => {
  it('200 — retourne accessToken + user', async () => {
    mockRedis.incr.mockResolvedValue(1)
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)
    mockBcrypt.compare.mockResolvedValue(true)

    const res = await request(app).post('/api/auth/login').send({
      email: 'kaelthas@riftarena.gg',
      password: 'SecurePass1!',
    })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('accessToken')
    expect(res.body.user).not.toHaveProperty('password')
  })

  it('401 — mauvais credentials', async () => {
    mockRedis.incr.mockResolvedValue(1)
    mockPrismaUser.findUnique.mockResolvedValue(null)

    const res = await request(app).post('/api/auth/login').send({
      email: 'ghost@riftarena.gg',
      password: 'WrongPass',
    })

    expect(res.status).toBe(401)
    expect(res.body.message).toBe('Identifiants invalides')
  })

  it('429 — rate limit dépassé (> 5 tentatives)', async () => {
    mockRedis.incr.mockResolvedValue(6)

    const res = await request(app).post('/api/auth/login').send({
      email: 'kaelthas@riftarena.gg',
      password: 'pass',
    })

    expect(res.status).toBe(429)
    expect(res.body.message).toMatch(/Trop de tentatives/)
  })

  it('400 — champs manquants (pas de password)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'kaelthas@riftarena.gg',
    })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/logout
// ══════════════════════════════════════════════════════════════════════════════

describe('POST /api/auth/logout', () => {
  it('200 — retourne message de déconnexion', async () => {
    // Pas de cookie refreshToken : logoutService retourne sans rien faire
    const res = await request(app).post('/api/auth/logout')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('message', 'Déconnecté')
  })

  it('200 — fonctionne même avec un token invalide dans le cookie', async () => {
    mockJwt.verify.mockImplementation(() => { throw new Error('expired') })

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', 'refreshToken=invalid_token')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('message', 'Déconnecté')
  })
})
