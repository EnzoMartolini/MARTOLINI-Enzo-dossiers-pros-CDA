import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    tournament: {
      findUnique: vi.fn(),
    },
    roster: {
      findUnique: vi.fn(),
    },
    tournamentRegistration: {
      findFirst: vi.fn(),
      create:    vi.fn(),
      delete:    vi.fn(),
    },
  },
}))

import { prisma } from '../../prisma/prisma.js'
import {
  registerRosterService,
  cancelRegistrationService,
  getRegistrationService,
} from '../services/registration.service.js'

beforeEach(() => vi.clearAllMocks())

const fakeTournament = {
  id: 1,
  status: 'UPCOMING',
  max_teams: 4,
  owner_id: 1,
  _count: { tournamentregistration: 2 },
}

const fakeRoster = {
  id: 1,
  team: { owner_id: 1 },
  leagueoflegendroster: {
    compositionleagueoflegendroster: [{}, {}, {}, {}, {}],
  },
}

// ── registerRosterService ─────────────────────────────────────────────────────

describe('registerRosterService', () => {
  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(registerRosterService({ tournamentId: 99, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — inscriptions fermées (tournoi non UPCOMING)', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...fakeTournament, status: 'ONGOING' })
    await expect(registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('409 — tournoi complet', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...fakeTournament, _count: { tournamentregistration: 4 } })
    await expect(registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('404 — roster introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue(null)
    await expect(registerRosterService({ tournamentId: 1, rosterId: 99, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner du roster', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue({ ...fakeRoster, team: { owner_id: 2 } })
    await expect(registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('400 — roster sans 5 joueurs (RG-007)', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue({
      ...fakeRoster,
      leagueoflegendroster: { compositionleagueoflegendroster: [{}, {}] },
    })
    await expect(registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 400 })
  })

  it('409 — roster déjà inscrit', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.tournamentRegistration.findFirst.mockResolvedValue({ id: 1 })
    await expect(registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('crée l\'inscription avec des données valides', async () => {
    prisma.tournament.findUnique.mockResolvedValue(fakeTournament)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)
    prisma.tournamentRegistration.create.mockResolvedValue({ id_roster: 1, id_tournament: 1 })

    const result = await registerRosterService({ tournamentId: 1, rosterId: 1, userId: 1 })

    expect(prisma.tournamentRegistration.create).toHaveBeenCalledOnce()
    expect(result).toHaveProperty('id_roster', 1)
  })
})

// ── cancelRegistrationService ─────────────────────────────────────────────────

describe('cancelRegistrationService', () => {
  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(cancelRegistrationService({ tournamentId: 99, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — impossible d\'annuler si tournoi lancé', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'ONGOING' })
    await expect(cancelRegistrationService({ tournamentId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('404 — aucune inscription pour cet utilisateur', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)
    await expect(cancelRegistrationService({ tournamentId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('supprime l\'inscription existante', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    prisma.tournamentRegistration.findFirst.mockResolvedValue({ id_roster: 1, id_tournament: 1 })
    prisma.tournamentRegistration.delete.mockResolvedValue({})

    await cancelRegistrationService({ tournamentId: 1, userId: 1 })

    expect(prisma.tournamentRegistration.delete).toHaveBeenCalledOnce()
  })
})

// ── getRegistrationService ────────────────────────────────────────────────────

describe('getRegistrationService', () => {
  it('404 — aucune inscription trouvée', async () => {
    prisma.tournamentRegistration.findFirst.mockResolvedValue(null)
    await expect(getRegistrationService({ tournamentId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('retourne l\'inscription avec le roster inclus', async () => {
    const fakeReg = { id_roster: 1, id_tournament: 1, roster: { team: { id: 1, name: 'Team A' } } }
    prisma.tournamentRegistration.findFirst.mockResolvedValue(fakeReg)
    const result = await getRegistrationService({ tournamentId: 1, userId: 1 })
    expect(result.id_roster).toBe(1)
  })
})
