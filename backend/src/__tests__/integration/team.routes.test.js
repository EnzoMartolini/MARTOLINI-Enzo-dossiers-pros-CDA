import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaTeam = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockPrismaUser = {
  findUnique: jest.fn(),
}

const mockPrismaProfilPlayer = {
  update: jest.fn(),
}

// Redis mocké car app.js le charge indirectement via auth.service (utilisé par d'autres routes)
const mockRedis = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue(null),
  del: jest.fn().mockResolvedValue(1),
  incr: jest.fn().mockResolvedValue(1),
  expire: jest.fn().mockResolvedValue(1),
  on: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: {
    team: mockPrismaTeam,
    user: mockPrismaUser,
    profilPlayerLeagueOfLegend: mockPrismaProfilPlayer,
  },
}))

jest.unstable_mockModule('../../lib/redis.js', () => ({
  redis: mockRedis,
}))

// jwt mocké pour que requireAuth ne plante pas en dehors du mode dev
jest.unstable_mockModule('jsonwebtoken', () => ({
  default: {
    sign: jest.fn().mockReturnValue('fake_token'),
    verify: jest.fn().mockReturnValue({ id: 2, role: 'PLAYER' }),
  },
}))

// ── Import app + supertest après tous les mocks ────────────────────────────────

const { default: app }     = await import('../../app.js')
const { default: request } = await import('supertest')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const fakeTeam = {
  id: 1,
  name: 'Les Invocateurs',
  tag: 'LI',
  game: 'LEAGUE_OF_LEGENDS',
  owner_id: 2,
  created_at: new Date('2026-03-01T00:00:00Z').toISOString(),
  user: { id: 2, username: 'kaelthas' },
  profilplayerleagueoflegend: [],
  teamjoinrequest: [],
}

// Forme formatée retournée par le service
const formattedTeam = {
  id: 1,
  name: 'Les Invocateurs',
  tag: 'LI',
  game: 'LEAGUE_OF_LEGENDS',
  created_at: fakeTeam.created_at,
  owner: { id: 2, username: 'kaelthas' },
  memberCount: 0,
  members: [],
  pendingRequests: [],
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/teams
// ══════════════════════════════════════════════════════════════════════════════

describe('GET /api/teams', () => {
  it('200 — retourne la liste des équipes', async () => {
    mockPrismaTeam.findMany.mockResolvedValue([fakeTeam])

    const res = await request(app).get('/api/teams')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body[0]).toHaveProperty('name', 'Les Invocateurs')
  })

  it('200 — retourne un tableau vide si aucune équipe', async () => {
    mockPrismaTeam.findMany.mockResolvedValue([])

    const res = await request(app).get('/api/teams')

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/teams/:id
// ══════════════════════════════════════════════════════════════════════════════

describe('GET /api/teams/:id', () => {
  it('200 — retourne l\'équipe demandée', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)

    const res = await request(app).get('/api/teams/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id', 1)
    expect(res.body).toHaveProperty('owner')
  })

  it('404 — équipe introuvable', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/teams/999')

    expect(res.status).toBe(404)
    expect(res.body.message).toMatch(/introuvable/i)
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/teams
// ══════════════════════════════════════════════════════════════════════════════

describe('POST /api/teams', () => {
  it('201 — crée l\'équipe (userId=2 en tant qu\'owner)', async () => {
    mockPrismaTeam.findFirst.mockResolvedValue(null)
    mockPrismaTeam.findUnique
      .mockResolvedValueOnce(null)       // vérif already owner
      .mockResolvedValue(fakeTeam)       // getTeamByIdService
    mockPrismaTeam.create.mockResolvedValue(fakeTeam)
    mockPrismaProfilPlayer.updateMany = jest.fn().mockResolvedValue({ count: 1 })

    const res = await request(app)
      .post('/api/teams')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({ name: 'Les Invocateurs', tag: 'li' })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('name', 'Les Invocateurs')
  })

  it('400 — champs manquants (pas de tag)', async () => {
    const res = await request(app)
      .post('/api/teams')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({ name: 'Les Invocateurs' })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })

  it('409 — nom d\'équipe déjà pris', async () => {
    mockPrismaTeam.findFirst.mockResolvedValue(fakeTeam) // conflit sur name

    const res = await request(app)
      .post('/api/teams')
      .set('x-user-id', '5')
      .set('x-user-role', 'PLAYER')
      .send({ name: 'Les Invocateurs', tag: 'LI' })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/déjà pris/)
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// PATCH /api/teams/:id
// ══════════════════════════════════════════════════════════════════════════════

describe('PATCH /api/teams/:id', () => {
  it('200 — met à jour l\'équipe avec l\'owner (x-user-id=2)', async () => {
    const updated = { ...fakeTeam, name: 'Nom Modifié' }
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.update.mockResolvedValue(updated)

    const res = await request(app)
      .patch('/api/teams/1')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({ name: 'Nom Modifié' })

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('name', 'Nom Modifié')
  })

  it('403 — utilisateur non-owner tente de modifier', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // owner_id = 2

    const res = await request(app)
      .patch('/api/teams/1')
      .set('x-user-id', '5')
      .set('x-user-role', 'PLAYER')
      .send({ name: 'Hack' })

    expect(res.status).toBe(403)
    expect(res.body.message).toBe('Accès interdit')
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// DELETE /api/teams/:id
// ══════════════════════════════════════════════════════════════════════════════

describe('DELETE /api/teams/:id', () => {
  it('200 — supprime l\'équipe avec l\'owner (x-user-id=2)', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.delete.mockResolvedValue(fakeTeam)

    const res = await request(app)
      .delete('/api/teams/1')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')

    expect(res.status).toBe(200)
  })

  it('403 — utilisateur non-owner tente de supprimer', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // owner_id = 2

    const res = await request(app)
      .delete('/api/teams/1')
      .set('x-user-id', '5')
      .set('x-user-role', 'PLAYER')

    expect(res.status).toBe(403)
    expect(res.body.message).toBe('Accès interdit')
  })
})
