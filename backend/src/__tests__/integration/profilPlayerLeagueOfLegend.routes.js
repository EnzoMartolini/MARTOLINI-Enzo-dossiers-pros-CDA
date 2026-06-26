import { jest } from '@jest/globals'

const mockPrismaProfilPlayer = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { profilPlayerLeagueOfLegend: mockPrismaProfilPlayer },
}))

// Mock fetch pour éviter les vrais appels Riot API
global.fetch = jest.fn()

const { default: app } = await import('../../app.js')
const { default: request } = await import('supertest')

const fakeProfil = {
  id: 1,
  id_user: 1,
  puuid: 'abc-123-puuid',
  role: 'MID',
  rank: 'GOLD II',
  team_id: null,
}

beforeEach(() => {
  jest.clearAllMocks()
  global.fetch
    .mockResolvedValueOnce({ json: async () => ({ puuid: 'abc-123-puuid' }) })
    .mockResolvedValueOnce({ json: async () => [{ queueType: 'RANKED_SOLO_5x5', tier: 'GOLD', rank: 'II' }] })
})

// ════════════════════════════════════════════════════════
// POST /api/profilPlayerLeagueOfLegend
// ════════════════════════════════════════════════════════
describe('POST /api/profilPlayerLeagueOfLegend', () => {
  it('201 — crée un profil', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(null)
    mockPrismaProfilPlayer.create.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({ gameName: 'Faker#KR1', role: 'MID' })

    expect(res.status).toBe(201)
  })

  it('400 — champs manquants', async () => {
    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({ gameName: 'Faker#KR1' })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })

  it('409 — profil déjà existant', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .post('/api/profilPlayerLeagueOfLegend')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({ gameName: 'Faker#KR1', role: 'MID' })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/déjà existant/)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/profilPlayerLeagueOfLegend
// ════════════════════════════════════════════════════════
describe('GET /api/profilPlayerLeagueOfLegend', () => {
  it('200 — retourne la liste des profils', async () => {
    mockPrismaProfilPlayer.findMany.mockResolvedValue([fakeProfil])

    const res = await request(app).get('/api/profilPlayerLeagueOfLegend')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
  })
})

// ════════════════════════════════════════════════════════
// GET /api/profilPlayerLeagueOfLegend/:id
// ════════════════════════════════════════════════════════
describe('GET /api/profilPlayerLeagueOfLegend/:id', () => {
  it('200 — retourne un profil', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const res = await request(app).get('/api/profilPlayerLeagueOfLegend/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('puuid', 'abc-123-puuid')
  })

  it('404 — profil introuvable', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/profilPlayerLeagueOfLegend/999')

    expect(res.status).toBe(404)
  })
})

// ════════════════════════════════════════════════════════
// PATCH /api/profilPlayerLeagueOfLegend/:id
// ════════════════════════════════════════════════════════
describe('PATCH /api/profilPlayerLeagueOfLegend/:id', () => {
  it('200 — met à jour le rank', async () => {
    const updated = { ...fakeProfil, rank: 'PLATINUM I' }
    mockPrismaProfilPlayer.update.mockResolvedValue(updated)

    const res = await request(app)
      .patch('/api/profilPlayerLeagueOfLegend/1')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({ rank: 'PLATINUM I' })

    expect(res.status).toBe(200)
    expect(res.body.rank).toBe('PLATINUM I')
  })

  it('400 — aucune donnée à modifier', async () => {
    const res = await request(app)
      .patch('/api/profilPlayerLeagueOfLegend/1')
      .set('x-user-id', '1').set('x-user-role', 'PLAYER')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/Aucune donnée/)
  })
})

// ════════════════════════════════════════════════════════
// DELETE /api/profilPlayerLeagueOfLegend/:id
// ════════════════════════════════════════════════════════
describe('DELETE /api/profilPlayerLeagueOfLegend/:id', () => {
  it('204 — supprime un profil', async () => {
    mockPrismaProfilPlayer.delete.mockResolvedValue(fakeProfil)

    const res = await request(app)
      .delete('/api/profilPlayerLeagueOfLegend/1')
      .set('x-user-id', '1').set('x-user-role', 'ADMIN')

    expect(res.status).toBe(204)
  })
})
