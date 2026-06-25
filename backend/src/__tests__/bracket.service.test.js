import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/redis.js', () => ({
  redis: { get: vi.fn(), set: vi.fn() },
}))

vi.mock('../services/match.service.js', () => ({
  createMatchService: vi.fn(),
}))

vi.mock('../services/tournament.service.js', () => ({
  closeTournamentService: vi.fn(),
}))

import { redis }                  from '../lib/redis.js'
import { createMatchService }     from '../services/match.service.js'
import { closeTournamentService } from '../services/tournament.service.js'
import { BRACKET_KEY, generateBracketService, advanceWinnerInBracket } from '../services/bracket.service.js'

beforeEach(() => vi.clearAllMocks())

// ── BRACKET_KEY ───────────────────────────────────────────────────────────────

describe('BRACKET_KEY', () => {
  it('génère la bonne clé Redis', () => {
    expect(BRACKET_KEY(1)).toBe('bracket:1')
    expect(BRACKET_KEY(42)).toBe('bracket:42')
  })
})

// ── generateBracketService ────────────────────────────────────────────────────

describe('generateBracketService', () => {
  const makeTournament = (n) => ({
    id: 1,
    format: 'SINGLE_ELIMINATION',
    seriesFormat: 'BO3',
    tournamentregistration: Array.from({ length: n }, (_, i) => ({
      id_roster: i + 1,
      roster: { team: { id: i + 1, name: `Team ${i + 1}`, tag: `T${i + 1}` } },
    })),
  })

  it('génère un bracket avec 4 équipes (2 matchs au round 1)', async () => {
    createMatchService.mockImplementation(({ firstRosterId, secondRosterId }) =>
      Promise.resolve({ id: firstRosterId * 10, first_roster_rel: {}, second_roster_rel: {} })
    )

    const bracket = await generateBracketService({ tournament: makeTournament(4) })

    expect(bracket.tournamentId).toBe(1)
    expect(bracket.rounds).toHaveLength(1)
    expect(bracket.rounds[0].matches).toHaveLength(2)
    expect(bracket.teams).toHaveLength(4)
    expect(createMatchService).toHaveBeenCalledTimes(2)
  })

  it('génère un bracket avec 8 équipes (4 matchs au round 1)', async () => {
    createMatchService.mockImplementation(({ firstRosterId }) =>
      Promise.resolve({ id: firstRosterId + 100, first_roster_rel: {}, second_roster_rel: {} })
    )

    const bracket = await generateBracketService({ tournament: makeTournament(8) })

    expect(bracket.rounds[0].matches).toHaveLength(4)
    expect(createMatchService).toHaveBeenCalledTimes(4)
  })

  it('initialise le winner de chaque match à null', async () => {
    createMatchService.mockResolvedValue({ id: 1, first_roster_rel: {}, second_roster_rel: {} })
    const bracket = await generateBracketService({ tournament: makeTournament(4) })
    bracket.rounds[0].matches.forEach((m) => expect(m.winner).toBeNull())
  })
})

// ── advanceWinnerInBracket ────────────────────────────────────────────────────

describe('advanceWinnerInBracket', () => {
  it('ne fait rien si le bracket n\'est pas dans Redis', async () => {
    redis.get.mockResolvedValue(null)
    await advanceWinnerInBracket(1, 10, 5)
    expect(redis.set).not.toHaveBeenCalled()
  })

  it('met à jour le winner du match dans Redis', async () => {
    const bracket = {
      rounds: [{ round: 1, matches: [{ matchId: 10, winner: null }, { matchId: 11, winner: null }] }],
    }
    redis.get.mockResolvedValue(JSON.stringify(bracket))
    redis.set.mockResolvedValue('OK')

    await advanceWinnerInBracket(1, 10, 5)

    const saved = JSON.parse(redis.set.mock.calls[0][1])
    expect(saved.rounds[0].matches[0].winner).toBe(5)
    expect(saved.rounds[0].matches[1].winner).toBeNull()
  })

  it('clôture le tournoi si c\'est le dernier match (finale terminée)', async () => {
    const bracket = {
      rounds: [{ round: 1, matches: [{ matchId: 10, winner: null }] }],
    }
    redis.get.mockResolvedValue(JSON.stringify(bracket))
    redis.set.mockResolvedValue('OK')
    closeTournamentService.mockResolvedValue({})

    await advanceWinnerInBracket(1, 10, 5)

    expect(closeTournamentService).toHaveBeenCalledWith({ tournamentId: 1 })
  })

  it('crée le round suivant si tous les matchs du round sont terminés (RG-042)', async () => {
    const bracket = {
      rounds: [{ round: 1, matches: [{ matchId: 10, winner: null }, { matchId: 11, winner: 2 }] }],
    }
    redis.get.mockResolvedValue(JSON.stringify(bracket))
    redis.set.mockResolvedValue('OK')
    createMatchService.mockResolvedValue({ id: 99, first_roster_rel: {}, second_roster_rel: {} })

    await advanceWinnerInBracket(1, 10, 5)

    const saved = JSON.parse(redis.set.mock.calls[0][1])
    expect(saved.rounds).toHaveLength(2)
    expect(saved.rounds[1].round).toBe(2)
    expect(saved.rounds[1].matches).toHaveLength(1)
    expect(createMatchService).toHaveBeenCalledWith({ tournamentId: 1, firstRosterId: 5, secondRosterId: 2 })
  })

  it('ne crée pas de round suivant si le match trouvé n\'est pas le dernier à se terminer', async () => {
    const bracket = {
      rounds: [{ round: 1, matches: [{ matchId: 10, winner: null }, { matchId: 11, winner: null }] }],
    }
    redis.get.mockResolvedValue(JSON.stringify(bracket))
    redis.set.mockResolvedValue('OK')

    await advanceWinnerInBracket(1, 10, 5)

    const saved = JSON.parse(redis.set.mock.calls[0][1])
    expect(saved.rounds).toHaveLength(1)
    expect(createMatchService).not.toHaveBeenCalled()
  })
})
