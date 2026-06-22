import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    tournament: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    tournamentRegistration: { findFirst: vi.fn(), create: vi.fn() },
    roster: { findUnique: vi.fn() },
    match: { create: vi.fn() },
    team: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    user: { findUnique: vi.fn() },
    profilPlayerLeagueOfLegend: { findUnique: vi.fn() },
    teamJoinRequest: { findFirst: vi.fn() },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn(), incr: vi.fn(), expire: vi.fn(), del: vi.fn(), on: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import { redis } from '../../lib/redis.js'
import app from '../../app.js'
import request from 'supertest'

const validToken = jwt.sign({ id: 1, username: 'testuser', role: 'PLAYER' }, 'test-jwt-secret', { expiresIn: '1h' })

const fakeTournament = {
  id: 1,
  format: 'SINGLE_ELIMINATION',
  seriesFormat: 'BO3',
  max_teams: 4,
  status: 'UPCOMING',
  start_date: new Date('2030-06-01').toISOString(),
  end_time: new Date('2030-06-02').toISOString(),
  owner_id: 1,
  user: { id: 1, username: 'testuser' },
  tournamentregistration: [],
  _count: { tournamentregistration: 0 },
}

beforeEach(() => vi.clearAllMocks())

describe('GET /api/tournaments', () => {
  it('200 — retourne la liste des tournois', async () => {
    prisma.tournament.findMany.mockResolvedValue([fakeTournament])

    const res = await request(app).get('/api/tournaments')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })
})

describe('GET /api/tournaments/:id', () => {
  it('200 — retourne le détail d\'un tournoi', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    redis.get.mockResolvedValue(null)

    const res = await request(app).get('/api/tournaments/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('format', 'SINGLE_ELIMINATION')
    expect(res.body).toHaveProperty('bracket', null)
  })

  it('200 — retourne le bracket depuis Redis si disponible (RG-042)', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    redis.get.mockResolvedValue(JSON.stringify({ rounds: [] }))

    const res = await request(app).get('/api/tournaments/1')

    expect(res.status).toBe(200)
    expect(res.body.bracket).toEqual({ rounds: [] })
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/tournaments/999')

    expect(res.status).toBe(404)
  })
})

describe('POST /api/tournaments', () => {
  it('401 — sans token', async () => {
    const res = await request(app)
      .post('/api/tournaments')
      .send({ format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', startDate: '2030-06-01T00:00:00Z', endTime: '2030-06-02T00:00:00Z' })

    expect(res.status).toBe(401)
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/tournaments')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ format: 'SINGLE_ELIMINATION' })

    expect(res.status).toBe(400)
  })

  it('400 — start_date dans le passé (RG-028)', async () => {
    const res = await request(app)
      .post('/api/tournaments')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', startDate: '2020-01-01T00:00:00Z', endTime: '2020-01-02T00:00:00Z' })

    expect(res.status).toBe(400)
  })

  it('201 — tournoi créé avec des données valides', async () => {
    prisma.tournament.create.mockResolvedValue(fakeTournament)

    const res = await request(app)
      .post('/api/tournaments')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', maxTeams: 4, startDate: '2030-06-01T00:00:00Z', endTime: '2030-06-02T00:00:00Z' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('status', 'UPCOMING')
  })
})

describe('POST /api/tournaments/:id/registration', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/tournaments/1/registration').send({ rosterId: 1 })

    expect(res.status).toBe(401)
  })

  it('409 — tournoi non UPCOMING', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...fakeTournament, status: 'ONGOING', _count: { tournamentregistration: 2 } })

    const res = await request(app)
      .post('/api/tournaments/1/registration')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ rosterId: 1 })

    expect(res.status).toBe(409)
  })
})

describe('POST /api/tournaments/:id/start', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/tournaments/1/start')

    expect(res.status).toBe(401)
  })

  it('403 — non owner', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...fakeTournament, owner_id: 99, tournamentregistration: [] })

    const res = await request(app)
      .post('/api/tournaments/1/start')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(403)
  })
})
