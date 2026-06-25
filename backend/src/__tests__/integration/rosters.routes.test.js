import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    team:   { findUnique: vi.fn() },
    roster: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    leagueOfLegendRoster:            { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    profilPlayerLeagueOfLegend:      { findUnique: vi.fn(), update: vi.fn() },
    compositionLeagueOfLegendRoster: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn(), incr: vi.fn(), expire: vi.fn(), del: vi.fn(), on: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import app from '../../app.js'
import request from 'supertest'

const validToken = jwt.sign({ id: 1, username: 'testuser', role: 'PLAYER' }, 'test-jwt-secret', { expiresIn: '1h' })

const fakeTeam   = { id: 1, owner_id: 1 }
const fakeRoster = {
  id: 1, id_team: 1,
  leagueoflegendroster: { id: 10, name: 'Main', compositionleagueoflegendroster: [] },
}

beforeEach(() => vi.clearAllMocks())

// ── GET /api/teams/:id/rosters ────────────────────────────────────────────────

describe('GET /api/teams/:id/rosters', () => {
  it('200 — retourne la liste des rosters', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findMany.mockResolvedValue([fakeRoster])

    const res = await request(app).get('/api/teams/1/rosters')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body[0].id).toBe(1)
  })

  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/teams/999/rosters')

    expect(res.status).toBe(404)
  })
})

// ── POST /api/teams/:id/rosters ───────────────────────────────────────────────

describe('POST /api/teams/:id/rosters', () => {
  it('400 — name manquant', async () => {
    const res = await request(app)
      .post('/api/teams/1/rosters')
      .send({})

    expect(res.status).toBe(400)
  })

  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/teams/1/rosters')
      .send({ name: 'Main' })

    expect(res.status).toBe(404)
  })

  it('409 — nom de roster déjà pris', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.leagueOfLegendRoster.findUnique.mockResolvedValue({ id: 1, name: 'Main' })

    const res = await request(app)
      .post('/api/teams/1/rosters')
      .send({ name: 'Main' })

    expect(res.status).toBe(409)
  })

  it('201 — roster créé', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.leagueOfLegendRoster.findUnique.mockResolvedValue(null)
    prisma.roster.create.mockResolvedValue(fakeRoster)

    const res = await request(app)
      .post('/api/teams/1/rosters')
      .send({ name: 'Main' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('id', 1)
  })
})

// ── POST /api/teams/:id/rosters/:rosterId/addMember ───────────────────────────

describe('POST /api/teams/:id/rosters/:rosterId/addMember', () => {
  it('400 — profilId manquant', async () => {
    const res = await request(app)
      .post('/api/teams/1/rosters/1/addMember')
      .set('Authorization', `Bearer ${validToken}`)
      .send({})

    expect(res.status).toBe(400)
  })
})

// ── DELETE /api/teams/:id/rosters/:rosterId/members/:profilId ─────────────────

describe('DELETE /api/teams/:id/rosters/:rosterId/members/:profilId', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .delete('/api/teams/1/rosters/1/members/1')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(404)
  })

  it('403 — non owner', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 99 })

    const res = await request(app)
      .delete('/api/teams/1/rosters/1/members/1')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(403)
  })
})
