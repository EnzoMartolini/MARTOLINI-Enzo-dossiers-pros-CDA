import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaTournament = {
  findUnique: jest.fn(),
}

const mockPrismaRoster = {
  findUnique: jest.fn(),
}

const mockPrismaRegistration = {
  findFirst: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: {
    tournament: mockPrismaTournament,
    roster: mockPrismaRoster,
    tournamentRegistration: mockPrismaRegistration,
  },
}))

// ── Import après mocks ─────────────────────────────────────────────────────────

const { registerRosterService, cancelRegistrationService } =
  await import('../../services/registration.service.js')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const fakeTournament = {
  id: 1,
  status: 'UPCOMING',
  max_teams: 8,
  owner_id: 2,
  _count: { tournamentregistration: 3 },
}

// Roster avec exactement 5 joueurs, owned by userId=2
const fakeRoster = {
  id: 10,
  team: { id: 1, owner_id: 2 },
  leagueoflegendroster: {
    compositionleagueoflegendroster: [
      { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 },
    ],
  },
}

const fakeRegistration = {
  id_roster: 10,
  id_tournament: 1,
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// registerRosterService
// ══════════════════════════════════════════════════════════════════════════════

describe('registerRosterService', () => {
  it('inscrit le roster et retourne l\'entrée créée', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaRoster.findUnique.mockResolvedValue(fakeRoster)
    mockPrismaRegistration.findFirst.mockResolvedValue(null) // pas encore inscrit
    mockPrismaRegistration.create.mockResolvedValue(fakeRegistration)

    const result = await registerRosterService({
      tournamentId: 1,
      rosterId: 10,
      userId: 2,
      userRole: 'PLAYER',
    })

    expect(mockPrismaRegistration.create).toHaveBeenCalled()
    expect(result).toEqual(fakeRegistration)
  })

  it('throw 404 si le tournoi est introuvable', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(null)

    const promise = registerRosterService({ tournamentId: 999, rosterId: 10, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 404, message: 'Tournoi introuvable' })
  })

  it('throw 409 si le statut n\'est pas UPCOMING (inscriptions fermées)', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue({ ...fakeTournament, status: 'ONGOING' })

    const promise = registerRosterService({ tournamentId: 1, rosterId: 10, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Les inscriptions sont fermées' })
  })

  it('throw 403 si l\'utilisateur n\'est pas owner du roster', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    // roster.team.owner_id = 2 mais userId = 5
    mockPrismaRoster.findUnique.mockResolvedValue(fakeRoster)

    const promise = registerRosterService({ tournamentId: 1, rosterId: 10, userId: 5, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 400 si le roster n\'a pas exactement 5 joueurs', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    const rosterWith3 = {
      ...fakeRoster,
      leagueoflegendroster: {
        compositionleagueoflegendroster: [{ id: 1 }, { id: 2 }, { id: 3 }],
      },
    }
    mockPrismaRoster.findUnique.mockResolvedValue(rosterWith3)

    const promise = registerRosterService({ tournamentId: 1, rosterId: 10, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 400, message: 'Le roster doit avoir exactement 5 joueurs' })
  })

  it('throw 409 si le roster est déjà inscrit', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaRoster.findUnique.mockResolvedValue(fakeRoster)
    mockPrismaRegistration.findFirst.mockResolvedValue(fakeRegistration) // déjà inscrit

    const promise = registerRosterService({ tournamentId: 1, rosterId: 10, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Ce roster est déjà inscrit à ce tournoi' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// cancelRegistrationService
// ══════════════════════════════════════════════════════════════════════════════

describe('cancelRegistrationService', () => {
  it('annule l\'inscription et appelle delete', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaRegistration.findFirst.mockResolvedValue(fakeRegistration)
    mockPrismaRegistration.delete.mockResolvedValue(fakeRegistration)

    await cancelRegistrationService({ tournamentId: 1, userId: 2 })

    expect(mockPrismaRegistration.delete).toHaveBeenCalled()
  })

  it('throw 404 si le tournoi est introuvable', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(null)

    const promise = cancelRegistrationService({ tournamentId: 999, userId: 2 })

    await expect(promise).rejects.toMatchObject({ status: 404, message: 'Tournoi introuvable' })
  })

  it('throw 409 si le tournoi n\'est plus UPCOMING', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue({ ...fakeTournament, status: 'ONGOING' })

    const promise = cancelRegistrationService({ tournamentId: 1, userId: 2 })

    await expect(promise).rejects.toMatchObject({ status: 409 })
  })

  it('throw 404 si aucune inscription trouvée pour cet utilisateur', async () => {
    mockPrismaTournament.findUnique.mockResolvedValue(fakeTournament)
    mockPrismaRegistration.findFirst.mockResolvedValue(null)

    const promise = cancelRegistrationService({ tournamentId: 1, userId: 2 })

    await expect(promise).rejects.toMatchObject({ status: 404, message: 'Aucune inscription trouvée' })
  })
})
