import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    match:      { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    tournament: { findUnique: vi.fn(), update: vi.fn() },
    game:       { create: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
    champion:   { upsert: vi.fn() },
    gameLeagueOfLegend: { create: vi.fn() },
    pick:       { create: vi.fn() },
    ban:        { create: vi.fn() },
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

const fakeMatch = {
  id: 1,
  first_roster: 1,
  second_roster: 2,
  id_tournament: 10,
  winner: null,
  first_roster_rel:    { team: { id: 1, name: 'Alpha', tag: 'A' }, leagueoflegendroster: null },
  second_roster_rel:   { team: { id: 2, name: 'Beta',  tag: 'B' }, leagueoflegendroster: null },
  winner_match_roster: null,
  tournament:          { id: 10, seriesFormat: 'BO3', status: 'ONGOING' },
  game: [],
}

beforeEach(() => vi.clearAllMocks())

// ── GET /api/matches/:id ──────────────────────────────────────────────────────

describe('GET /api/matches/:id', () => {
  it('200 — retourne le match', async () => {
    prisma.match.findUnique.mockResolvedValue(fakeMatch)

    const res = await request(app).get('/api/matches/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id', 1)
  })

  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/matches/999')

    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('message')
  })
})

// ── POST /api/matches/:id/games ───────────────────────────────────────────────

describe('POST /api/matches/:id/games', () => {
  it('400 — winnerRosterId manquant', async () => {
    const res = await request(app)
      .post('/api/matches/1/games')
      .send({})

    expect(res.status).toBe(400)
  })

  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/matches/1/games')
      .send({ winnerRosterId: 1 })

    expect(res.status).toBe(404)
  })

  it('400 — roster gagnant invalide', async () => {
    prisma.match.findUnique.mockResolvedValue(fakeMatch)

    const res = await request(app)
      .post('/api/matches/1/games')
      .send({ winnerRosterId: 99 })

    expect(res.status).toBe(400)
  })

  it('201 — soumet le résultat avec succès', async () => {
    prisma.match.findUnique.mockResolvedValue(fakeMatch)
    prisma.match.update.mockResolvedValue({ ...fakeMatch, winner: 1 })
    redis.get.mockResolvedValue(null)
    redis.set.mockResolvedValue('OK')

    const res = await request(app)
      .post('/api/matches/1/games')
      .send({ winnerRosterId: 1 })

    expect(res.status).toBe(201)
  })
})

// ── POST /api/matches/:id/draft ───────────────────────────────────────────────

describe('POST /api/matches/:id/draft', () => {
  it('401 — sans token', async () => {
    const res = await request(app)
      .post('/api/matches/1/draft')
      .send({ bluePicks: [], redPicks: [], blueBans: [], redBans: [] })

    expect(res.status).toBe(401)
  })

  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/matches/1/draft')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ bluePicks: [], redPicks: [], blueBans: [], redBans: [] })

    expect(res.status).toBe(404)
  })
})
