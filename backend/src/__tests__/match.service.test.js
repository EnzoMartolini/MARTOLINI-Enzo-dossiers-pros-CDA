import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    match:      { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    tournament: { findUnique: vi.fn() },
    game:       { create: vi.fn() },
  },
}))

vi.mock('../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn() },
}))

vi.mock('../services/bracket.service.js', () => ({
  BRACKET_KEY:             (id) => `bracket:tournament:${id}`,
  advanceWinnerInBracket:  vi.fn(),
  generateBracketService:  vi.fn(),
}))

vi.mock('../services/games.service.js', () => ({
  createGameService:       vi.fn(),
  submitGameResultService: vi.fn(),
}))

import { prisma }                  from '../../prisma/prisma.js'
import { redis }                   from '../lib/redis.js'
import { advanceWinnerInBracket }  from '../services/bracket.service.js'
import { createGameService }       from '../services/games.service.js'
import {
  getMatchByIdService,
  createMatchService,
  updateMatchResultService,
  deleteMatchService,
  getTeamMatchesService,
  getMatchesByTournamentIdService,
} from '../services/match.service.js'

beforeEach(() => vi.clearAllMocks())

// ── getMatchByIdService ───────────────────────────────────────────────────────

describe('getMatchByIdService', () => {
  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)
    await expect(getMatchByIdService(99)).rejects.toMatchObject({ status: 404 })
  })

  it('retourne le match avec ses relations', async () => {
    const fakeMatch = { id: 1, first_roster_rel: {}, second_roster_rel: {}, game: [], tournament: {} }
    prisma.match.findUnique.mockResolvedValue(fakeMatch)
    const result = await getMatchByIdService(1)
    expect(result.id).toBe(1)
    expect(prisma.match.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 1 } }))
  })
})

// ── createMatchService ────────────────────────────────────────────────────────

describe('createMatchService', () => {
  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(createMatchService({ tournamentId: 99, firstRosterId: 1, secondRosterId: 2 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — tournoi non ONGOING', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'UPCOMING' })
    await expect(createMatchService({ tournamentId: 1, firstRosterId: 1, secondRosterId: 2 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('crée un match et lance automatiquement la game 1', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1, status: 'ONGOING' })
    const fakeMatch = { id: 10, first_roster_rel: { team: {} }, second_roster_rel: { team: {} } }
    prisma.match.create.mockResolvedValue(fakeMatch)
    createGameService.mockResolvedValue({ id: 1 })

    const result = await createMatchService({ tournamentId: 1, firstRosterId: 1, secondRosterId: 2 })

    expect(result.id).toBe(10)
    expect(createGameService).toHaveBeenCalledWith({ matchId: 10 })
  })
})

// ── updateMatchResultService ──────────────────────────────────────────────────

describe('updateMatchResultService', () => {
  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)
    await expect(updateMatchResultService({ matchId: 99, winnerRosterId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('400 — roster gagnant n\'appartient pas au match', async () => {
    prisma.match.findUnique.mockResolvedValue({ id: 1, first_roster: 1, second_roster: 2, id_tournament: 10 })
    await expect(updateMatchResultService({ matchId: 1, winnerRosterId: 99 }))
      .rejects.toMatchObject({ status: 400 })
  })

  it('met à jour le résultat et avance le bracket', async () => {
    prisma.match.findUnique.mockResolvedValue({ id: 1, first_roster: 1, second_roster: 2, id_tournament: 10 })
    prisma.match.update.mockResolvedValue({ id: 1, winner: 1, loser: 2 })
    advanceWinnerInBracket.mockResolvedValue()

    const result = await updateMatchResultService({ matchId: 1, winnerRosterId: 1 })

    expect(result.winner).toBe(1)
    expect(advanceWinnerInBracket).toHaveBeenCalledWith(10, 1, 1)
    expect(prisma.match.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ winner: 1, loser: 2 }) })
    )
  })

  it('gère correctement le loser quand le second roster gagne', async () => {
    prisma.match.findUnique.mockResolvedValue({ id: 1, first_roster: 1, second_roster: 2, id_tournament: 10 })
    prisma.match.update.mockResolvedValue({ id: 1, winner: 2, loser: 1 })
    advanceWinnerInBracket.mockResolvedValue()

    await updateMatchResultService({ matchId: 1, winnerRosterId: 2 })

    expect(prisma.match.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ winner: 2, loser: 1 }) })
    )
  })
})

// ── deleteMatchService ────────────────────────────────────────────────────────

describe('deleteMatchService', () => {
  it('404 — match introuvable', async () => {
    prisma.match.findUnique.mockResolvedValue(null)
    await expect(deleteMatchService({ matchId: 99 })).rejects.toMatchObject({ status: 404 })
  })

  it('supprime le match du bracket Redis et de la DB', async () => {
    prisma.match.findUnique.mockResolvedValue({ id: 1, id_tournament: 10 })
    const bracket = { rounds: [{ matches: [{ matchId: 1 }, { matchId: 2 }] }] }
    redis.get.mockResolvedValue(JSON.stringify(bracket))
    redis.set.mockResolvedValue('OK')
    prisma.match.delete.mockResolvedValue({})

    await deleteMatchService({ matchId: 1 })

    const savedBracket = JSON.parse(redis.set.mock.calls[0][1])
    expect(savedBracket.rounds[0].matches).toHaveLength(1)
    expect(savedBracket.rounds[0].matches[0].matchId).toBe(2)
    expect(prisma.match.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })

  it('supprime le match même si pas de bracket Redis', async () => {
    prisma.match.findUnique.mockResolvedValue({ id: 1, id_tournament: 10 })
    redis.get.mockResolvedValue(null)
    prisma.match.delete.mockResolvedValue({})

    await deleteMatchService({ matchId: 1 })

    expect(prisma.match.delete).toHaveBeenCalled()
    expect(redis.set).not.toHaveBeenCalled()
  })
})

// ── getTeamMatchesService ─────────────────────────────────────────────────────

describe('getTeamMatchesService', () => {
  it('retourne les matchs terminés d\'une équipe', async () => {
    prisma.match.findMany.mockResolvedValue([
      { id: 1, winner: 1, first_roster_rel: { team: {} }, second_roster_rel: { team: {} }, tournament: {} },
    ])
    const result = await getTeamMatchesService(1)
    expect(Array.isArray(result)).toBe(true)
    expect(result[0].id).toBe(1)
    expect(prisma.match.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ winner: { not: null } }) })
    )
  })

  it('retourne un tableau vide si l\'équipe n\'a aucun match', async () => {
    prisma.match.findMany.mockResolvedValue([])
    const result = await getTeamMatchesService(99)
    expect(result).toEqual([])
  })
})

// ── getMatchesByTournamentIdService ───────────────────────────────────────────

describe('getMatchesByTournamentIdService', () => {
  it('404 — tournoi introuvable', async () => {
    prisma.tournament.findUnique.mockResolvedValue(null)
    await expect(getMatchesByTournamentIdService(99)).rejects.toMatchObject({ status: 404 })
  })

  it('retourne les matchs du tournoi', async () => {
    prisma.tournament.findUnique.mockResolvedValue({ id: 1 })
    prisma.match.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }])
    const result = await getMatchesByTournamentIdService(1)
    expect(result).toHaveLength(2)
  })
})
