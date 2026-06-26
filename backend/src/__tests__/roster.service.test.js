import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    team:     { findUnique: vi.fn() },
    roster:   { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    leagueOfLegendRoster:              { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    profilPlayerLeagueOfLegend:        { findUnique: vi.fn() },
    compositionLeagueOfLegendRoster:   { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  },
}))

import { prisma } from '../../prisma/prisma.js'
import {
  createRosterService,
  getRostersByTeamIdService,
  addPlayerToRosterService,
  removePlayerFromRosterService,
} from '../services/roster.service.js'

beforeEach(() => vi.clearAllMocks())

const fakeTeam   = { id: 1, owner_id: 1 }
const fakeRoster = {
  id: 1, id_team: 1,
  leagueoflegendroster: { id: 10, compositionleagueoflegendroster: [] },
}

// ── createRosterService ───────────────────────────────────────────────────────

describe('createRosterService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(createRosterService({ teamId: 99, name: 'Main', userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — nom de roster déjà pris', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.leagueOfLegendRoster.findUnique.mockResolvedValue({ id: 1, name: 'Main' })
    await expect(createRosterService({ teamId: 1, name: 'Main', userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('crée le roster avec des données valides', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.leagueOfLegendRoster.findUnique.mockResolvedValue(null)
    prisma.roster.create.mockResolvedValue({ id: 1, id_team: 1, leagueoflegendroster: { id: 10, name: 'Main', compositionleagueoflegendroster: [] } })

    const result = await createRosterService({ teamId: 1, name: 'Main', userId: 1 })

    expect(prisma.roster.create).toHaveBeenCalledOnce()
    expect(result.id).toBe(1)
  })
})

// ── getRostersByTeamIdService ─────────────────────────────────────────────────

describe('getRostersByTeamIdService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(getRostersByTeamIdService(99)).rejects.toMatchObject({ status: 404 })
  })

  it('retourne les rosters de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findMany.mockResolvedValue([fakeRoster])
    const result = await getRostersByTeamIdService(1)
    expect(result).toHaveLength(1)
  })
})

// ── addPlayerToRosterService ──────────────────────────────────────────────────

describe('addPlayerToRosterService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(addPlayerToRosterService({ teamId: 99, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('404 — roster introuvable ou pas de cette équipe', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(null)
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 99, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('404 — profil joueur introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(null)
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 99, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('400 — joueur pas membre de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: 99 })
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 400 })
  })

  it('409 — joueur déjà dans le roster', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue({
      ...fakeRoster,
      leagueoflegendroster: { id: 10, compositionleagueoflegendroster: [{ id_profil_player: 1 }] },
    })
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: 1 })
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('409 — capitaine déjà assigné (RG-025)', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue({
      ...fakeRoster,
      leagueoflegendroster: { id: 10, compositionleagueoflegendroster: [{ id_profil_player: 5, is_captain: true }] },
    })
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: 1 })
    await expect(addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 1, isCaptain: true, userId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('ajoute le joueur avec succès', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: 1 })
    prisma.compositionLeagueOfLegendRoster.create.mockResolvedValue({ id: 1, id_profil_player: 1, id_roster: 10, is_captain: false })

    const result = await addPlayerToRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 })

    expect(prisma.compositionLeagueOfLegendRoster.create).toHaveBeenCalledOnce()
    expect(result.id_profil_player).toBe(1)
  })
})

// ── removePlayerFromRosterService ─────────────────────────────────────────────

describe('removePlayerFromRosterService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(removePlayerFromRosterService({ teamId: 99, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })
    await expect(removePlayerFromRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('404 — roster introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(null)
    await expect(removePlayerFromRosterService({ teamId: 1, rosterId: 99, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('404 — joueur pas dans ce roster', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.compositionLeagueOfLegendRoster.findUnique.mockResolvedValue(null)
    await expect(removePlayerFromRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('retire le joueur avec succès', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.roster.findUnique.mockResolvedValue(fakeRoster)
    prisma.compositionLeagueOfLegendRoster.findUnique.mockResolvedValue({ id_profil_player: 1, id_roster: 10 })
    prisma.compositionLeagueOfLegendRoster.delete.mockResolvedValue({})

    await removePlayerFromRosterService({ teamId: 1, rosterId: 1, profilId: 1, userId: 1 })

    expect(prisma.compositionLeagueOfLegendRoster.delete).toHaveBeenCalledWith({ where: { id_profil_player: 1 } })
  })
})
