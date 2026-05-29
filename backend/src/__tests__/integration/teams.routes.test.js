import { describe, it, expect, vi, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'

process.env.JWT_SECRET = 'test-jwt-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    team: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn() },
    profilPlayerLeagueOfLegend: { findUnique: vi.fn(), update: vi.fn() },
    teamJoinRequest: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  },
}))

vi.mock('../../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn(), incr: vi.fn(), expire: vi.fn(), del: vi.fn(), on: vi.fn() },
}))

import { prisma } from '../../../prisma/prisma.js'
import app from '../../app.js'
import request from 'supertest'

const validToken = jwt.sign({ id: 1, username: 'testuser', role: 'PLAYER' }, 'test-jwt-secret', { expiresIn: '1h' })

const fakeTeam = {
  id: 1, name: 'Team Alpha', tag: 'ALPH', game: 'LEAGUE_OF_LEGENDS', created_at: new Date().toISOString(),
  user: { id: 1, username: 'testuser' },
  profilplayerleagueoflegend: [],
  teamjoinrequest: [],
}

beforeEach(() => vi.clearAllMocks())

describe('GET /api/teams', () => {
  it('200 — retourne la liste des équipes', async () => {
    prisma.team.findMany.mockResolvedValue([fakeTeam])

    const res = await request(app).get('/api/teams')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })
})

describe('GET /api/teams/:id', () => {
  it('200 — retourne le détail d\'une équipe', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)

    const res = await request(app).get('/api/teams/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('name', 'Team Alpha')
  })

  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/teams/999')

    expect(res.status).toBe(404)
  })
})

describe('POST /api/teams', () => {
  it('401 — sans token', async () => {
    const res = await request(app)
      .post('/api/teams')
      .send({ name: 'Team Alpha', tag: 'ALPH' })

    expect(res.status).toBe(401)
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ name: 'Team Alpha' })

    expect(res.status).toBe(400)
  })

  it('201 — crée une équipe', async () => {
    prisma.team.findFirst.mockResolvedValue(null)
    prisma.team.findUnique.mockResolvedValue(null)
    prisma.team.create.mockResolvedValue(fakeTeam)

    const res = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ name: 'Team Alpha', tag: 'ALPH' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('name', 'Team Alpha')
  })

  it('409 — nom ou tag déjà pris', async () => {
    prisma.team.findFirst.mockResolvedValue(fakeTeam)

    const res = await request(app)
      .post('/api/teams')
      .set('Authorization', `Bearer ${validToken}`)
      .send({ name: 'Team Alpha', tag: 'ALPH' })

    expect(res.status).toBe(409)
  })
})

describe('POST /api/teams/:id/requests', () => {
  it('401 — sans token', async () => {
    const res = await request(app).post('/api/teams/1/requests')

    expect(res.status).toBe(401)
  })

  it('403 — sans profil joueur (RG-020)', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .post('/api/teams/1/requests')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(403)
  })

  it('201 — demande créée avec succès', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: null })
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 1, id_user: 1, id_team: 1, sent_by: 'PLAYER' })

    const res = await request(app)
      .post('/api/teams/1/requests')
      .set('Authorization', `Bearer ${validToken}`)

    expect(res.status).toBe(201)
  })
})
