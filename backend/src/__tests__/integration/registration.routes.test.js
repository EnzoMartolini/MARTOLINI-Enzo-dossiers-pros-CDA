import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    tournament:             { findUnique: vi.fn() },
    roster:                 { findUnique: vi.fn() },
    tournamentRegistration: { findFirst: vi.fn(), create: vi.fn(), delete: vi.fn() },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn(), incr: vi.fn(), expire: vi.fn(), del: vi.fn(), on: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import app from '../../app.js'
import request from 'supertest'

const validToken = jwt.sign({ id: 1, username: 'testuser', role: 'PLAYER' }, 'test-jwt-secret', { expiresIn: '1h' })

const fakeTournament = { id: 1, status: 'UPCOMING', max_teams: 8, _count: { tournamentregistration: 0 } }
const fakeRoster = {
  id: 1,
  team: { owner_id: 1 },
  leagueoflegendroster: {
    compositionleagueoflegendroster: [{}, {}, {}, {}, {}],
  },
}

beforeEach(() => vi.clearAllMocks())

// ── GET /api/tournaments/:id/registration ─────────────────────────────────────

describe('GET /api/tournaments/:id/registration', () => {
  it('401 — sans token', async () => {
    const res = await request(app).get('/api/tournaments/1/registration')
    expect(res.status).toBe(401)
  })

  it('404 — aucune inscription trouvée', async () => {
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)

    const res = await request(app)
      .get('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('200 — retourne l\'inscription', async () => {
    prisma.tournamentRegistration.findFirst.mockResolvedValue({ id_roster: 1, id_tournament: 1 })

    const res = await request(app)
      .get('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id_tournament', 1)
  })
})

// ── POST /api/tournaments/:id/registration ────────────────────────────────────

describe('POST /api/tournaments/:id/registration', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/tournaments/1/registration').send({ rosterId: 1 })
    expect(res.status).toBe(401)
  })

  it('400 — rosterId manquant', async () => {
    const res = await request(app)
      .post('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({})

    expect(res.status).toBe(400)
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 1 })

    expect(res.status).toBe(404)
  })

  it('409 — inscriptions fermées', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'ONGOING', _count: { tournamentregistration: 0 } })

    const res = await request(app)
      .post('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 1 })

    expect(res.status).toBe(409)
  })

  it('201 — inscription créée', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)
    prisma.tournamentRegistration.create.mockResolvedValue({ id_roster: 1, id_tournament: 1 })

    const res = await request(app)
      .post('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 1 })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('id_tournament', 1)
  })
})

// ── PATCH /api/tournaments/:id/registration ───────────────────────────────────

describe('PATCH /api/tournaments/:id/registration', () => {
  it('401 — sans token', async () => {
    const res = await request(app).patch('/api/tournaments/1/registration').send({ rosterId: 2 })
    expect(res.status).toBe(401)
  })

  it('400 — rosterId manquant', async () => {
    const res = await request(app)
      .patch('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({})

    expect(res.status).toBe(400)
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .patch('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 2 })

    expect(res.status).toBe(404)
  })

  it('409 — tournoi non UPCOMING', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'ONGOING' })

    const res = await request(app)
      .patch('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 2 })

    expect(res.status).toBe(409)
  })

  it('200 — inscription mise à jour', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    prisma.tournamentRegistration.findFirst.mockResolvedValue({ id_roster: 1, id_tournament: 1 })
    prisma.roster.findUnique.mockResolvedValue({ id: 2, team: { owner_id: 1 }, leagueoflegendroster: { compositionleagueoflegendroster: [{}, {}, {}, {}, {}] } })
    prisma.tournamentRegistration.delete.mockResolvedValue({})
    prisma.tournamentRegistration.create.mockResolvedValue({ id_roster: 2, id_tournament: 1 })

    const res = await request(app)
      .patch('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 2 })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id_roster', 2)
  })
})

// ── DELETE /api/tournaments/:id/registration ──────────────────────────────────

describe('DELETE /api/tournaments/:id/registration', () => {
  it('401 — sans token', async () => {
    const res = await request(app).delete('/api/tournaments/1/registration')
    expect(res.status).toBe(401)
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .delete('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('404 — aucune inscription trouvée', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)

    const res = await request(app)
      .delete('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('204 — inscription annulée', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    prisma.tournamentRegistration.findFirst.mockResolvedValue({ id_roster: 1, id_tournament: 1 })
    prisma.tournamentRegistration.delete.mockResolvedValue({})

    const res = await request(app)
      .delete('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(204)
  })
})
