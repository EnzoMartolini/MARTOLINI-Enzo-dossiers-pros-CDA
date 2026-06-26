import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    team:    { findUnique: vi.fn(), findFirst: vi.fn() },
    user:    { findUnique: vi.fn() },
    profilPlayerLeagueOfLegend: { findUnique: vi.fn(), update: vi.fn() },
    teamJoinRequest: {
      findFirst:  vi.fn(),
      findUnique: vi.fn(),
      findMany:   vi.fn(),
      create:     vi.fn(),
      update:     vi.fn(),
      delete:     vi.fn(),
    },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn(), incr: vi.fn(), expire: vi.fn(), del: vi.fn(), on: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import app from '../../app.js'
import request from 'supertest'

const validToken = jwt.sign({ id: 1, username: 'testuser', role: 'PLAYER' }, 'test-jwt-secret', { expiresIn: '1h' })

beforeEach(() => vi.clearAllMocks())

// ── GET /api/request/notifications ───────────────────────────────────────────

describe('GET /api/request/notifications', () => {
  it('401 — sans token', async () => {
    const res = await request(app).get('/api/request/notifications')
    expect(res.status).toBe(401)
  })

  it('200 — retourne invitations et joinRequests', async () => {
    prisma.teamJoinRequest.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
    prisma.team.findFirst.mockResolvedValue(null)

    const res = await request(app)
      .get('/api/request/notifications')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('invitations')
    expect(res.body).toHaveProperty('joinRequests')
  })
})

// ── POST /api/request/:id/requests ───────────────────────────────────────────

describe('POST /api/request/:id/requests', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/request/1/requests')
    expect(res.status).toBe(401)
  })

  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/request/99/requests')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('409 — le capitaine ne peut pas rejoindre sa propre équipe', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })

    const res = await request(app)
      .post('/api/request/1/requests')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(409)
  })

  it('201 — demande envoyée avec succès', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, id_user: 1, team_id: null })
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 10, id_user: 1, id_team: 1, sent_by: 'PLAYER' })

    const res = await request(app)
      .post('/api/request/1/requests')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('sent_by', 'PLAYER')
  })
})

// ── POST /api/request/:id/invites ─────────────────────────────────────────────

describe('POST /api/request/:id/invites', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/request/1/invites').send({ targetUsername: 'player' })
    expect(res.status).toBe(401)
  })

  it('400 — targetUsername manquant', async () => {
    const res = await request(app)
      .post('/api/request/1/invites')
      .set('Authorization', `Bearer ${validToken}`)
      .send({})

    expect(res.status).toBe(400)
  })

  it('403 — non owner de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 99 })

    const res = await request(app)
      .post('/api/request/1/invites')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ targetUsername: 'player2' })

    expect(res.status).toBe(403)
  })

  it('201 — invitation envoyée', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue({ id: 2, username: 'player2' })
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 11, id_user: 2, id_team: 1, sent_by: 'TEAM' })

    const res = await request(app)
      .post('/api/request/1/invites')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ targetUsername: 'player2' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('sent_by', 'TEAM')
  })
})

// ── PATCH /api/request/:id/requests/:requestId ───────────────────────────────

describe('PATCH /api/request/:id/requests/:requestId', () => {
  it('401 — sans token', async () => {
    const res = await request(app).patch('/api/request/1/requests/1').send({ status: 'ACCEPTED' })
    expect(res.status).toBe(401)
  })

  it('400 — status invalide', async () => {
    const res = await request(app)
      .patch('/api/request/1/requests/1')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ status: 'INVALID' })

    expect(res.status).toBe(400)
  })

  it('404 — demande introuvable', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .patch('/api/request/1/requests/99')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ status: 'ACCEPTED' })

    expect(res.status).toBe(404)
  })

  it('200 — demande acceptée', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_team: 1, id_user: 2 })
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.teamJoinRequest.update.mockResolvedValue({ id: 1, status: 'ACCEPTED' })
    prisma.profilPlayerLeagueOfLegend.update.mockResolvedValue({})

    const res = await request(app)
      .patch('/api/request/1/requests/1')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ status: 'ACCEPTED' })

    expect(res.status).toBe(200)
  })
})

// ── DELETE /api/request/requests/:requestId ───────────────────────────────────

describe('DELETE /api/request/requests/:requestId', () => {
  it('401 — sans token', async () => {
    const res = await request(app).delete('/api/request/requests/1')
    expect(res.status).toBe(401)
  })

  it('404 — demande introuvable', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .delete('/api/request/requests/99')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('204 — demande annulée', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_user: 1, id_team: 1 })
    prisma.teamJoinRequest.delete.mockResolvedValue({})

    const res = await request(app)
      .delete('/api/request/requests/1')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(204)
  })
})
