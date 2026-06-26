import { jest } from '@jest/globals'

const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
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

const { default: app } = await import('../../app.js')
const { default: request } = await import('supertest')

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
    mockPrismaUser.create.mockResolvedValue(fakeUser)

    const res = await request(app)
      .post('/api/users')
      .set('x-user-id', '1').set('x-user-role', 'ADMIN')
      .send({ username: 'testuser', mail: 'test@mail.com', password: 'pass123' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/users')
      .set('x-user-id', '1').set('x-user-role', 'ADMIN')
      .send({ username: 'testuser' })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })

  it('409 — doublon mail/username', async () => {
    mockPrismaUser.findFirst.mockResolvedValue(fakeUser)

    const res = await request(app)
      .post('/api/users')
      .set('x-user-id', '1').set('x-user-role', 'ADMIN')
      .send({ username: 'testuser', mail: 'test@mail.com', password: 'pass123' })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/déjà existant/)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/users/:id
// ════════════════════════════════════════════════════════
describe('GET /api/users/:id', () => {
  it('200 — retourne un utilisateur', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)

    const res = await request(app).get('/api/users/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })

  it('404 — utilisateur introuvable', async () => {
    mockPrismaUser.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/users/999')

    expect(res.status).toBe(404)
    expect(res.body.message).toMatch(/introuvable/)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/users
// ════════════════════════════════════════════════════════
describe('GET /api/users', () => {
  it('200 — retourne la liste des utilisateurs', async () => {
    mockPrismaUser.findMany.mockResolvedValue([safeUser])

    const res = await request(app).get('/api/users')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })
})

// ════════════════════════════════════════════════════════
// PATCH /api/users/:id
// ════════════════════════════════════════════════════════
describe('PATCH /api/users/:id', () => {
  it('200 — met à jour le mail (owner)', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    mockPrismaUser.update.mockResolvedValue(updated)

    const res = await request(app)
      .patch('/api/users/1')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({ mail: 'new@mail.com' })

    expect(res.status).toBe(200)
    expect(res.body.mail).toBe('new@mail.com')
  })

  it('403 — utilisateur non autorisé', async () => {
    const res = await request(app)
      .patch('/api/users/1')
      .set('x-user-id', '2').set('x-user-role', 'PLAYER')
      .send({ mail: 'hack@mail.com' })

    expect(res.status).toBe(403)
  })
})

// ════════════════════════════════════════════════════════
// DELETE /api/users/:id
// ════════════════════════════════════════════════════════
describe('DELETE /api/users/:id', () => {
  it('204 — supprime un utilisateur (owner)', async () => {
    mockPrismaUser.delete.mockResolvedValue(fakeUser)

    const res = await request(app)
      .delete('/api/users/1')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')

    expect(res.status).toBe(204)
  })

  it('403 — utilisateur non autorisé', async () => {
    const res = await request(app)
      .delete('/api/users/1')
      .set('x-user-id', '2').set('x-user-role', 'PLAYER')

    expect(res.status).toBe(403)
  })
})
