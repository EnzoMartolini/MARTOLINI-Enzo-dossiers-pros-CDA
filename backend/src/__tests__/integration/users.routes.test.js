import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────
const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { user: mockPrismaUser },
}))

jest.unstable_mockModule('bcrypt', () => ({
  default: { hash: jest.fn().mockResolvedValue('hashed_password') },
}))

// ── Import app après mocks ─────────────────────────────
const { default: app } = await import('../../app.js')
const { default: request } = await import('supertest')

// ── Helpers ────────────────────────────────────────────
const fakeUser = {
  id: 1,
  username: 'testuser',
  mail: 'test@mail.com',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date().toISOString(),
}

const { password: _, ...safeUser } = fakeUser

beforeEach(() => jest.clearAllMocks())

// ════════════════════════════════════════════════════════
// POST /api/users
// ════════════════════════════════════════════════════════
describe('POST /api/users', () => {
  it('201 — crée un utilisateur', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(null)
    mockPrismaUser.create.mockResolvedValue({ ...fakeUser, created_at: fakeUser.created_at })

    const res = await request(app)
      .post('/api/users')
      .send({ username: 'testuser', mail: 'test@mail.com', password: 'pass123' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ username: 'testuser' })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('400 — doublon mail/username', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser)

    const res = await request(app)
      .post('/api/users')
      .send({ username: 'testuser', mail: 'test@mail.com', password: 'pass123' })

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/déjà existant/)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/users?username=xxx
// ════════════════════════════════════════════════════════
describe('GET /api/users', () => {
  it('200 — retourne un utilisateur', async () => {
    mockPrismaUser.findUnique.mockResolvedValue({ ...fakeUser, created_at: fakeUser.created_at })

    const res = await request(app)
      .get('/api/users')
      .query({ username: 'testuser' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })

  it('400 — username manquant', async () => {
    const res = await request(app).get('/api/users')

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('400 — utilisateur introuvable', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .get('/api/users')
      .query({ username: 'ghost' })

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/introuvable/)
  })
})

// ════════════════════════════════════════════════════════
// PATCH /api/users/:id
// ════════════════════════════════════════════════════════
describe('PATCH /api/users/:id', () => {
  it('200 — met à jour le mail', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    mockPrismaUser.update.mockResolvedValue(updated)

    const res = await request(app)
      .patch('/api/users/1')
      .send({ mail: 'new@mail.com' })

    expect(res.status).toBe(200)
    expect(res.body.mail).toBe('new@mail.com')
    expect(res.body).not.toHaveProperty('password')
  })

  it('400 — aucune donnée à modifier', async () => {
    const res = await request(app)
      .patch('/api/users/1')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/Aucune donnée/)
  })
})

// ════════════════════════════════════════════════════════
// DELETE /api/users/:id
// ════════════════════════════════════════════════════════
describe('DELETE /api/users/:id', () => {
  it('200 — supprime un utilisateur', async () => {
    mockPrismaUser.delete.mockResolvedValue({ ...fakeUser, created_at: fakeUser.created_at })

    const res = await request(app).delete('/api/users/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })
})