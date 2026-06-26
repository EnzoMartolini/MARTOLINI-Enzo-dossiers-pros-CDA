import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaTournament = {
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockPrismaRegistration = {
  findFirst: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
}

const mockRedis = {
  set: jest.fn().mockResolvedValue('OK'),
  get: jest.fn().mockResolvedValue(null),
  del: jest.fn().mockResolvedValue(1),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: {
    tournament: mockPrismaTournament,
    tournamentRegistration: mockPrismaRegistration,
  },
}))

jest.unstable_mockModule('../../lib/redis.js', () => ({
  redis: mockRedis,
}))

// bracket.service est importé par tournament.service — on le mock aussi
jest.unstable_mockModule('../../services/bracket.service.js', () => ({
  BRACKET_KEY: (id) => `bracket:${id}`,
  generateBracketService: jest.fn().mockResolvedValue([]),
}))

// ── Import après mocks ─────────────────────────────────────────────────────────

const {
  createTournamentService,
  updateTournamentService,
  deleteTournamentService,
} = await import('../../services/tournament.service.js')

// ── Fixtures ───────────────────────────────────────────────────────────────────

// startDate dans le futur lointain pour éviter les faux positifs
const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
const futureEnd   = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

const fakeTournament = {
  id: 1,
  format: 'SINGLE_ELIMINATION',
  seriesFormat: 'BO1',
  max_teams: 8,
  start_date: new Date(futureStart),
  end_time: new Date(futureEnd),
  cashprize: 500,
  participation_price: null,
  status: 'UPCOMING',
  owner_id: 2,
  created_at: new Date('2026-01-01T00:00:00Z'),
  user: { id: 2, username: 'organizer' },
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// createTournamentService
// ══════════════════════════════════════════════════════════════════════════════

describe('createTournamentService', () => {
  it('crée et retourne le tournoi', async () => {
    mockPrismaTournament.create.mockResolvedValue(fakeTournament)

    const result = await createTournamentService({
      format: 'SINGLE_ELIMINATION',
      seriesFormat: 'BO1',
      maxTeams: 8,
      startDate: futureStart,
      endTime: futureEnd,
      cashprize: 500,
      participationPrice: null,
      userId: 2,
    })

    expect(mockPrismaTournament.create).toHaveBeenCalled()
    expect(result).toEqual(fakeTournament)
  })

  it('throw 400 si startDate est dans le passé', async () => {
    const pastDate = new Date(Date.now() - 1000).toISOString()

    const promise = createTournamentService({
      format: 'SINGLE_ELIMINATION',
      seriesFormat: 'BO1',
      startDate: pastDate,
      endTime: futureEnd,
      userId: 2,
    })

    await expect(promise).rejects.toMatchObject({ status: 400, message: 'La date de début doit être dans le futur' })
  })

  it('throw 400 si endTime est avant startDate', async () => {
    const start = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
    const end   = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

    const promise = createTournamentService({
      format: 'SINGLE_ELIMINATION',
      seriesFormat: 'BO1',
      startDate: start,
      endTime: end,
      userId: 2,
    })

    await expect(promise).rejects.toMatchObject({ status: 400, message: 'La date de fin doit être après la date de début' })
  })

  it('throw 400 si maxTeams est invalide (ex: 5)', async () => {
    const promise = createTournamentService({
      format: 'SINGLE_ELIMINATION',
      seriesFormat: 'BO1',
      maxTeams: 5,
      startDate: futureStart,
      endTime: futureEnd,
      userId: 2,
    })

    await expect(promise).rejects.toMatchObject({ status: 400, message: 'max_teams doit être 4, 8, 16 ou 32' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// updateTournamentService
// ══════════════════════════════════════════════════════════════════════════════

describe('updateTournamentService', () => {
  it('met à jour le tournoi si l\'utilisateur est owner', async () => {
    const updated = { ...fakeTournament, cashprize: 1000 }
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaTournament.update.mockResolvedValue(updated)

    const result = await updateTournamentService({
      id: 1,
      data: { cashprize: 1000 },
      userId: 2,
      userRole: 'PLAYER',
    })

    expect(result.cashprize).toBe(1000)
    expect(mockPrismaTournament.update).toHaveBeenCalled()
  })

  it('met à jour le tournoi si l\'utilisateur est ADMIN (bypass statut)', async () => {
    const ongoingTournament = { ...fakeTournament, status: 'ONGOING' }
    const updated = { ...ongoingTournament, cashprize: 2000 }
    mockPrismaTournament.findUnique.mockResolvedValue(ongoingTournament)
    mockPrismaTournament.update.mockResolvedValue(updated)

    const result = await updateTournamentService({
      id: 1,
      data: { cashprize: 2000 },
      userId: 99,
      userRole: 'ADMIN',
    })

    expect(result.cashprize).toBe(2000)
  })

  it('throw 403 si l\'utilisateur n\'est pas owner', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament) // owner_id = 2

    const promise = updateTournamentService({
      id: 1,
      data: { cashprize: 100 },
      userId: 5,
      userRole: 'PLAYER',
    })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 409 si le statut n\'est pas UPCOMING (non-admin)', async () => {
    const ongoingTournament = { ...fakeTournament, status: 'ONGOING' }
    mockPrismaTournament.findUnique.mockResolvedValue(ongoingTournament)

    const promise = updateTournamentService({
      id: 1,
      data: { cashprize: 100 },
      userId: 2, // owner
      userRole: 'PLAYER',
    })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Impossible de modifier un tournoi déjà lancé' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// deleteTournamentService
// ══════════════════════════════════════════════════════════════════════════════

describe('deleteTournamentService', () => {
  it('supprime le tournoi si l\'utilisateur est owner', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaTournament.delete.mockResolvedValue(fakeTournament)

    await deleteTournamentService({ id: 1, userId: 2, userRole: 'PLAYER' })

    expect(mockPrismaTournament.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })

  it('supprime le tournoi si l\'utilisateur est ADMIN (bypass owner)', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaTournament.delete.mockResolvedValue(fakeTournament)

    await deleteTournamentService({ id: 1, userId: 99, userRole: 'ADMIN' })

    expect(mockPrismaTournament.delete).toHaveBeenCalled()
  })

  it('throw 403 si l\'utilisateur n\'est pas owner', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)

    const promise = deleteTournamentService({ id: 1, userId: 5, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 409 si le statut n\'est pas UPCOMING', async () => {
    const finishedTournament = { ...fakeTournament, status: 'FINISHED' }
    mockPrismaTournament.findUnique.mockResolvedValue(finishedTournament)

    const promise = deleteTournamentService({ id: 1, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Impossible de supprimer un tournoi déjà lancé' })
  })
})
