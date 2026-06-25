import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    tournament: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn(), delete: vi.fn() },
    match: { create: vi.fn() },
  },
}))

vi.mock('../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn() },
}))

vi.mock('../services/bracket.service.js', () => ({
  BRACKET_KEY: (id) => `bracket:tournament:${id}`,
  generateBracketService: vi.fn().mockResolvedValue({ rounds: [] }),
}))

import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'
import {
  createTournamentService,
  startTournamentService,
  getTournamentByIdService,
  updateTournamentService,
  deleteTournamentService,
} from '../services/tournament.service.js'

beforeEach(() => vi.clearAllMocks())

describe('createTournamentService', () => {
  it('refuse si start_date est dans le passé (RG-028)', async () => {
    await expect(
      createTournamentService({
        format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', maxTeams: 4,
        startDate: '2020-01-01T00:00:00Z', endTime: '2020-01-02T00:00:00Z', userId: 1,
      })
    ).rejects.toMatchObject({ status: 400 })
  })

  it('refuse si end_time <= start_date (RG-029)', async () => {
    await expect(
      createTournamentService({
        format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', maxTeams: 4,
        startDate: '2030-01-02T00:00:00Z', endTime: '2030-01-01T00:00:00Z', userId: 1,
      })
    ).rejects.toMatchObject({ status: 400 })
  })

  it('refuse si max_teams n\'est pas une puissance de 2 valide', async () => {
    await expect(
      createTournamentService({
        format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', maxTeams: 5,
        startDate: '2030-06-01T00:00:00Z', endTime: '2030-06-02T00:00:00Z', userId: 1,
      })
    ).rejects.toMatchObject({ status: 400 })
  })

  it('crée un tournoi avec des données valides', async () => {
    prisma.tournament.create.mockResolvedValue({
      id: 1, format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3',
      max_teams: 4, status: 'UPCOMING', user: { id: 1, username: 'owner' },
    })

    const result = await createTournamentService({
      format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3', maxTeams: 4,
      startDate: '2030-06-01T00:00:00Z', endTime: '2030-06-02T00:00:00Z', userId: 1,
    })

    expect(result.status).toBe('UPCOMING')
    expect(prisma.tournament.create).toHaveBeenCalledOnce()
  })
})

describe('startTournamentService', () => {
  it('refuse si l\'user n\'est pas owner', async () => {
    prisma.tournament.findUnique.mockResolvedValue({
      id: 1, status: 'UPCOMING', owner_id: 2, tournamentregistration: [],
    })

    await expect(
      startTournamentService({ tournamentId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('annule le tournoi si moins de 4 équipes (RG-035)', async () => {
    prisma.tournament.findUnique.mockResolvedValue({
      id: 1, status: 'UPCOMING', owner_id: 1,
      format: 'SINGLE_ELIMINATION', seriesFormat: 'BO3',
      tournamentregistration: [
        { id_roster: 1, roster: { team: { id: 1, name: 'A', tag: 'AA' } } },
        { id_roster: 2, roster: { team: { id: 2, name: 'B', tag: 'BB' } } },
      ],
    })
    prisma.tournament.update.mockResolvedValue({ id: 1, status: 'CANCELLED' })

    await expect(
      startTournamentService({ tournamentId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 409 })

    expect(prisma.tournament.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'CANCELLED' } })
    )
  })

  it('409 — tournoi déjà lancé (non UPCOMING)', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'ONGOING', owner_id: 1, tournamentregistration: [] })
    await expect(startTournamentService({ tournamentId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })
})

describe('getTournamentByIdService', () => {
  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(getTournamentByIdService(99)).rejects.toMatchObject({ status: 404 })
  })

  it('retourne le tournoi sans bracket si Redis est vide', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, format: 'SINGLE_ELIMINATION', tournamentregistration: [] })
    redis.get.mockResolvedValue(null)
    const result = await getTournamentByIdService(1)
    expect(result.id).toBe(1)
    expect(result.bracket).toBeNull()
  })

  it('retourne le bracket depuis Redis s\'il existe (RG-042)', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, tournamentregistration: [] })
    redis.get.mockResolvedValue(JSON.stringify({ rounds: [{ round: 1 }] }))
    const result = await getTournamentByIdService(1)
    expect(result.bracket).toEqual({ rounds: [{ round: 1 }] })
  })
})

describe('updateTournamentService', () => {
  const baseTournament = { id: 1, status: 'UPCOMING', owner_id: 1, start_date: new Date('2030-06-01') }

  it('erreur — pas d\'id', async () => {
    await expect(updateTournamentService({ id: null, data: {}, userId: 1, userRole: 'PLAYER' }))
      .rejects.toThrow('tournamentId requis')
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(updateTournamentService({ id: 99, data: { format: 'BO1' }, userId: 1, userRole: 'PLAYER' }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...baseTournament, owner_id: 2 })
    await expect(updateTournamentService({ id: 1, data: { format: 'BO1' }, userId: 1, userRole: 'PLAYER' }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('409 — tournoi non UPCOMING', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...baseTournament, status: 'ONGOING' })
    await expect(updateTournamentService({ id: 1, data: { format: 'BO1' }, userId: 1, userRole: 'PLAYER' }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('erreur — aucune donnée à modifier', async () => {
    prisma.tournament.findUnique.mockResolvedValue(baseTournament)
    await expect(updateTournamentService({ id: 1, data: {}, userId: 1, userRole: 'PLAYER' }))
      .rejects.toThrow('Aucune donnée à modifier')
  })

  it('400 — start_date dans le passé', async () => {
    prisma.tournament.findUnique.mockResolvedValue(baseTournament)
    await expect(updateTournamentService({ id: 1, data: { startDate: '2020-01-01T00:00:00Z' }, userId: 1, userRole: 'PLAYER' }))
      .rejects.toMatchObject({ status: 400 })
  })

  it('met à jour avec des données valides', async () => {
    prisma.tournament.findUnique.mockResolvedValue(baseTournament)
    prisma.tournament.update.mockResolvedValue({ ...baseTournament, max_teams: 8 })
    const result = await updateTournamentService({ id: 1, data: { maxTeams: 8 }, userId: 1, userRole: 'PLAYER' })
    expect(result.max_teams).toBe(8)
  })

  it('ADMIN peut modifier sans vérification d\'ownership', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ ...baseTournament, owner_id: 99 })
    prisma.tournament.update.mockResolvedValue({ ...baseTournament, status: 'CANCELLED' })
    const result = await updateTournamentService({ id: 1, data: { status: 'CANCELLED' }, userId: 1, userRole: 'ADMIN' })
    expect(result.status).toBe('CANCELLED')
  })
})

describe('deleteTournamentService', () => {
  it('erreur — pas d\'id', async () => {
    await expect(deleteTournamentService({ id: null, userId: 1 })).rejects.toThrow('tournamentId requis')
  })

  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(deleteTournamentService({ id: 99, userId: 1 })).rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, owner_id: 2, status: 'UPCOMING' })
    await expect(deleteTournamentService({ id: 1, userId: 1 })).rejects.toMatchObject({ status: 403 })
  })

  it('409 — tournoi déjà lancé', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, owner_id: 1, status: 'ONGOING' })
    await expect(deleteTournamentService({ id: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })

  it('supprime le tournoi avec des données valides', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, owner_id: 1, status: 'UPCOMING' })
    prisma.tournament.delete.mockResolvedValue({ id: 1 })
    await deleteTournamentService({ id: 1, userId: 1 })
    expect(prisma.tournament.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })
})