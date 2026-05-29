import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

vi.mock('bcrypt', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed_password') },
}))

vi.mock('../lib/redis.js', () => ({
  redis: {
    get: vi.fn(),
    set: vi.fn(),
    incr: vi.fn(),
    expire: vi.fn(),
    del: vi.fn(),
    on: vi.fn(),
  },
}))

import { prisma } from '../../../prisma/prisma.js'
import app from '../../app.js'
import request from 'supertest'

const fakeUser = {
  id: 1,
  username: 'testuser',
  mail: 'test@mail.com',
  password: 'hashed_password',
  role: 'PLAYER',
  created_at: new Date().toISOString(),
}

beforeEach(() => vi.clearAllMocks())

describe('POST /api/users', () => {
  it('201 — crée un utilisateur', async () => {
    prisma.user.findFirst.mockResolvedValue(null)
    prisma.user.create.mockResolvedValue(fakeUser)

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
  })

  it('400 — doublon mail/username', async () => {
    prisma.user.findFirst.mockResolvedValue(fakeUser)

    const res = await request(app)
      .post('/api/users')
      .send({ username: 'testuser', mail: 'test@mail.com', password: 'pass123' })

    expect(res.status).toBe(400)
  })
})

describe('GET /api/users', () => {
  it('200 — retourne un utilisateur', async () => {
    prisma.user.findUnique.mockResolvedValue(fakeUser)

    const res = await request(app).get('/api/users').query({ username: 'testuser' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('username', 'testuser')
    expect(res.body).not.toHaveProperty('password')
  })

  it('400 — utilisateur introuvable', async () => {
    prisma.user.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/users').query({ username: 'ghost' })

    expect(res.status).toBe(400)
  })
})

describe('PATCH /api/users/:id', () => {
  it('200 — met à jour le mail', async () => {
    const updated = { ...fakeUser, mail: 'new@mail.com' }
    prisma.user.update.mockResolvedValue(updated)

    const res = await request(app).patch('/api/users/1').send({ mail: 'new@mail.com' })

    expect(res.status).toBe(200)
    expect(res.body).not.toHaveProperty('password')
  })
})

describe('DELETE /api/users/:id', () => {
  it('200 — supprime un utilisateur', async () => {
    prisma.user.delete.mockResolvedValue(fakeUser)

    const res = await request(app).delete('/api/users/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('username', 'testuser')
  })
})
