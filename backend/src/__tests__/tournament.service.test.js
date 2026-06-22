import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    tournament: {
      findUnique: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    match: { create: vi.fn() },
  },
}))

vi.mock('../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn() },
}))

import { prisma } from '../../prisma/prisma.js'
import { createTournamentService, startTournamentService } from '../services/tournament.service.js'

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
})