import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaTournament = {
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

// Autres modèles prisma référencés par d'autres routes montées dans app.js
const mockPrismaUser          = { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() }
const mockPrismaTeam          = { findFirst: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() }
const mockPrismaRegistration  = { findFirst: jest.fn(), create: jest.fn(), delete: jest.fn() }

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
    tournament: mockPrismaTournament,
    user: mockPrismaUser,
    team: mockPrismaTeam,
    tournamentRegistration: mockPrismaRegistration,
  },
}))

jest.unstable_mockModule('../../lib/redis.js', () => ({
  redis: mockRedis,
}))

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: {
    sign: jest.fn().mockReturnValue('fake_token'),
    verify: jest.fn().mockReturnValue({ id: 2, role: 'PLAYER' }),
  },
}))

// bracket.service est importé par tournament.service et match.service (dépendance circulaire)
// On expose tous les exports pour éviter les erreurs de résolution ESM
jest.unstable_mockModule('../../services/bracket.service.js', () => ({
  BRACKET_KEY: (id) => `bracket:${id}`,
  generateBracketService: jest.fn().mockResolvedValue([]),
  advanceWinnerInBracket: jest.fn().mockResolvedValue(undefined),
}))

// ── Import app + supertest après tous les mocks ────────────────────────────────

const { default: app }     = await import('../../app.js')
const { default: request } = await import('supertest')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const futureEnd   = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

const fakeTournament = {
  id: 1,
  format: 'SINGLE_ELIMINATION',
  seriesFormat: 'BO1',
  max_teams: 8,
  start_date: new Date(futureStart).toISOString(),
  end_time: new Date(futureEnd).toISOString(),
  cashprize: 500,
  participation_price: null,
  status: 'UPCOMING',
  owner_id: 2,
  created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
  user: { id: 2, username: 'organizer' },
  _count: { tournamentregistration: 0 },
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/tournaments
// ══════════════════════════════════════════════════════════════════════════════

describe('GET /api/tournaments', () => {
  it('200 — retourne la liste des tournois', async () => {
    mockPrismaTournament.findMany.mockResolvedValue([fakeTournament])

    const res = await request(app).get('/api/tournaments')

    expect(res.status).toBe(200)
    expect(Array.isArray(res.body)).toBe(true)
    expect(res.body[0]).toHaveProperty('format', 'SINGLE_ELIMINATION')
  })

  it('200 — retourne un tableau vide si aucun tournoi', async () => {
    mockPrismaTournament.findMany.mockResolvedValue([])

    const res = await request(app).get('/api/tournaments')

    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/tournaments/:id
// ══════════════════════════════════════════════════════════════════════════════

describe('GET /api/tournaments/:id', () => {
  it('200 — retourne le tournoi avec son bracket (null si pas en cache)', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockRedis.get.mockResolvedValue(null) // pas de bracket en cache

    const res = await request(app).get('/api/tournaments/1')

    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('id', 1)
    expect(res.body).toHaveProperty('bracket', null)
  })

  it('404 — tournoi introuvable', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(null)

    const res = await request(app).get('/api/tournaments/999')

    expect(res.status).toBe(404)
    expect(res.body.message).toMatch(/introuvable/i)
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/tournaments
// ══════════════════════════════════════════════════════════════════════════════

describe('POST /api/tournaments', () => {
  it('201 — crée le tournoi', async () => {
    mockPrismaTournament.create.mockResolvedValue(fakeTournament)

    const res = await request(app)
      .post('/api/tournaments')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({
        format: 'SINGLE_ELIMINATION',
        seriesFormat: 'BO1',
        maxTeams: 8,
        startDate: futureStart,
        endTime: futureEnd,
        cashprize: 500,
      })

    expect(res.status).toBe(201)
    expect(res.body).toHaveProperty('format', 'SINGLE_ELIMINATION')
  })

  it('400 — champs requis manquants (pas de format)', async () => {
    const res = await request(app)
      .post('/api/tournaments')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({
        seriesFormat: 'BO1',
        startDate: futureStart,
        endTime: futureEnd,
      })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('message')
  })

  it('400 — startDate dans le passé', async () => {
    const pastDate = new Date(Date.now() - 1000).toISOString()

    const res = await request(app)
      .post('/api/tournaments')
      .set('x-user-id', '2')
      .set('x-user-role', 'PLAYER')
      .send({
        format: 'SINGLE_ELIMINATION',
        seriesFormat: 'BO1',
        startDate: pastDate,
        endTime: futureEnd,
      })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/futur/)
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// DELETE /api/tournaments/:id
// ══════════════════════════════════════════════════════════════════════════════

describe('DELETE /api/tournaments/:id', () => {
  it('204 — supprime le tournoi avec admin (x-user-role=ADMIN)', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament) // owner_id=2, UPCOMING
    mockPrismaTournament.delete.mockResolvedValue(fakeTournament)

    const res = await request(app)
      .delete('/api/tournaments/1')
      .set('x-user-id', '99')
      .set('x-user-role', 'ADMIN')

    expect(res.status).toBe(204)
  })

  it('403 — utilisateur non-owner et non-admin', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament) // owner_id=2

    const res = await request(app)
      .delete('/api/tournaments/1')
      .set('x-user-id', '5')
      .set('x-user-role', 'PLAYER')

    expect(res.status).toBe(403)
    expect(res.body.message).toBe('Accès interdit')
  })

  it('409 — impossible de supprimer un tournoi non-UPCOMING', async () => {
    const ongoingTournament = { ...fakeTournament, status: 'ONGOING' }
    mockPrismaTournament.findUnique.mockResolvedValue(ongoingTournament)

    const res = await request(app)
      .delete('/api/tournaments/1')
      .set('x-user-id', '2') // owner
      .set('x-user-role', 'PLAYER')

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/déjà lancé/)
  })
})
