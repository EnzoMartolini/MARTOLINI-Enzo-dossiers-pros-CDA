import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────
const mockPrismaProfilPlayer = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockPrismaUser = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: {
    profilPlayerLeagueOfLegend: mockPrismaProfilPlayer,
    user: mockPrismaUser,
  },
}))

jest.unstable_mockModule('bcrypt', () => ({
  default: { hash: jest.fn().mockResolvedValue('hashed_password') },
}))

// ── Import app après mocks ─────────────────────────────
const { default: app } = await import('../../app.js')
const { default: request } = await import('supertest')

// ── Helpers ────────────────────────────────────────────
const fakeProfil = {
  id: 1,
  id_user: 42,
  puuid: 'abc-123-puuid',
  role: 'MID',
  rank: 'GOLD',
  team_id: null,
  created_at: new Date().toISOString(),
}

beforeEach(() => jest.clearAllMocks())

// ════════════════════════════════════════════════════════
// POST /api/profilPlayerLeagueOfLegend
// ════════════════════════════════════════════════════════
describe('POST /api/profilPlayerLeagueOfLegend', () => {
  it('201 — crée un profil', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(null)
    mockPrismaProfilPlayer.create.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .send({ userId: 42, puuid: 'abc-123-puuid', role: 'MID', rank: 'GOLD' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('puuid', 'abc-123-puuid')
    expect(res.body).toHaveProperty('role', 'MID')
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .send({ userId: 42 })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('400 — profil déjà existant', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .send({ userId: 42, puuid: 'abc', role: 'MID', rank: 'GOLD' })

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/déjà existant/)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/profilPlayerLeagueOfLegend?userId=42
// ════════════════════════════════════════════════════════
describe('GET /api/profilPlayerLeagueOfLegend', () => {
  it('200 — retourne un profil par userId', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .get('/api/profilPlayerLeagueOfLegend')
      .query({ userId: '42' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('puuid', 'abc-123-puuid')
  })

  it('200 — retourne un profil par profilPlayerId', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .get('/api/profilPlayerLeagueOfLegend')
      .query({ profilPlayerId: '1' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id', 1)
  })

  it('400 — aucun identifiant fourni', async () => {
    const res = await request(app).get('/api/profilPlayerLeagueOfLegend')

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('400 — profil introuvable', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(null)

    const res = await request(app)
      .get('/api/profilPlayerLeagueOfLegend')
      .query({ userId: '999' })

    expect(res.status).toBe(400)
  })
})

// ════════════════════════════════════════════════════════
// PATCH /api/profilPlayerLeagueOfLegend/:id
// ════════════════════════════════════════════════════════
describe('PATCH /api/profilPlayerLeagueOfLegend/:id', () => {
  it('200 — met à jour le rank', async () => {
    const updated = { ...fakeProfil, rank: 'PLATINUM' }
    mockPrismaProfilPlayer.update.mockResolvedValue(updated)

    const res = await request(app)
      .patch('/api/profilPlayerLeagueOfLegend/1')
      .send({ rank: 'PLATINUM' })

    expect(res.status).toBe(200)
    expect(res.body.rank).toBe('PLATINUM')
  })

  it('400 — aucune donnée à modifier', async () => {
    const res = await request(app)
      .patch('/api/profilPlayerLeagueOfLegend/1')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/Aucune donnée/)
  })
})

// ════════════════════════════════════════════════════════
// DELETE /api/profilPlayerLeagueOfLegend/:id
// ════════════════════════════════════════════════════════
describe('DELETE /api/profilPlayerLeagueOfLegend/:id', () => {
  it('200 — supprime un profil', async () => {
    mockPrismaProfilPlayer.delete.mockResolvedValue(fakeProfil)

    const res = await request(app).delete('/api/profilPlayerLeagueOfLegend/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('puuid', 'abc-123-puuid')
  })
})