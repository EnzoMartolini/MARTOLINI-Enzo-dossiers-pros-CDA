import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const BRACKET_KEY = (id) => `bracket:${id}`

export const getMatchByIdService = async (matchId) => {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      first_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      second_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      winner_match_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
      tournament: { select: { id: true, seriesFormat: true, status: true } },
      game: { orderBy: { id: 'asc' } },
    },
  })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })
  return match
}

export const getMatchesByTournamentIdService = async (tournamentId) => {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })

  return prisma.match.findMany({
    where: { id_tournament: tournamentId },
    include: {
      first_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      second_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      winner_match_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
      game: { orderBy: { id: 'asc' } },
    },
    orderBy: { id: 'asc' },
  })
}

export const createMatchService = async ({ tournamentId, firstRosterId, secondRosterId }) => {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.status !== 'ONGOING') {
    throw Object.assign(new Error('Le tournoi n\'est pas en cours'), { status: 409 })
  }

  const match = await prisma.match.create({
    data: {
      first_roster: firstRosterId,
      second_roster: secondRosterId,
      id_tournament: tournamentId,
    },
    include: {
      first_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      second_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
    },
  })

  const cachedRaw = await redis.get(BRACKET_KEY(tournamentId))
  if (cachedRaw) {
    const bracket = JSON.parse(cachedRaw)
    const lastRound = bracket.rounds[bracket.rounds.length - 1]
    lastRound.matches.push({
      matchId: match.id,
      roster1: firstRosterId,
      roster2: secondRosterId,
      winner: null,
    })
    await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
  }

  return match
}

export const updateMatchResultService = async ({ matchId, winnerRosterId }) => {
  const match = await prisma.match.findUnique({ where: { id: matchId } })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })

  if (winnerRosterId !== match.first_roster && winnerRosterId !== match.second_roster) {
    throw Object.assign(new Error('Roster gagnant invalide'), { status: 400 })
  }

  const loserRosterId = winnerRosterId === match.first_roster
    ? match.second_roster
    : match.first_roster

  const updated = await prisma.match.update({
    where: { id: matchId },
    data: { winner: winnerRosterId, loser: loserRosterId, ended_at: new Date() },
    include: {
      first_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
      second_roster_rel: { include: { team: { select: { id: true, name: true, tag: true } } } },
    },
  })

  await advanceWinnerInBracket(match.id_tournament, matchId, winnerRosterId)

  return updated
}

export const deleteMatchService = async ({ matchId }) => {
  const match = await prisma.match.findUnique({ where: { id: matchId } })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })

  // Retrait du bracket Redis
  const cachedRaw = await redis.get(BRACKET_KEY(match.id_tournament))
  if (cachedRaw) {
    const bracket = JSON.parse(cachedRaw)
    for (const round of bracket.rounds) {
      round.matches = round.matches.filter((m) => m.matchId !== matchId)
    }
    await redis.set(BRACKET_KEY(match.id_tournament), JSON.stringify(bracket))
  }

  await prisma.match.delete({ where: { id: matchId } })
}

export const generateNextRoundService = async ({ tournamentId }) => {
  const cachedRaw = await redis.get(BRACKET_KEY(tournamentId))
  if (!cachedRaw) throw Object.assign(new Error('Bracket introuvable'), { status: 404 })

  const bracket = JSON.parse(cachedRaw)
  const lastRound = bracket.rounds[bracket.rounds.length - 1]

  const allDone = lastRound.matches.every((m) => m.winner !== null)
  if (!allDone) {
    throw Object.assign(new Error('Le round en cours n\'est pas terminé'), { status: 409 })
  }

  const winners = lastRound.matches.map((m) => m.winner)
  if (winners.length === 1) {
    throw Object.assign(new Error('Le tournoi est déjà en finale'), { status: 409 })
  }

  const nextMatches = []
  for (let i = 0; i + 1 < winners.length; i += 2) {
    const match = await prisma.match.create({
      data: {
        first_roster: winners[i],
        second_roster: winners[i + 1],
        id_tournament: tournamentId,
      },
    })
    nextMatches.push({
      matchId: match.id,
      roster1: winners[i],
      roster2: winners[i + 1],
      winner: null,
    })
  }

  bracket.rounds.push({ round: lastRound.round + 1, matches: nextMatches })
  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))

  return bracket
}

export const submitGameResultService = async ({ matchId, winnerRosterId, userId, userRole }) => {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      game: true,
      tournament: { select: { id: true, seriesFormat: true } },
    },
  })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })
  if (match.winner !== null) {
    throw Object.assign(new Error('Ce match est déjà terminé'), { status: 409 })
  }

  // Admin bypass — pas besoin d'être capitaine
  if (userRole !== 'ADMIN') {
    const userProfil = await prisma.profilPlayerLeagueOfLegend.findUnique({
      where: { id_user: userId },
      include: {
        compositionleagueoflegendroster: {
          include: { roster: { include: { roster: true } } },
        },
      },
    })

    const composition = userProfil?.compositionleagueoflegendroster
    if (!composition) {
      throw Object.assign(new Error('Vous n\'êtes capitaine d\'aucun roster'), { status: 403 })
    }
    if (!composition.is_captain) {
      throw Object.assign(new Error('Seul le capitaine peut soumettre un score'), { status: 403 })
    }

    const rosterBaseId = composition.roster?.roster?.id
    if (rosterBaseId !== match.first_roster && rosterBaseId !== match.second_roster) {
      throw Object.assign(new Error('Votre roster ne participe pas à ce match'), { status: 403 })
    }
  }

  if (winnerRosterId !== match.first_roster && winnerRosterId !== match.second_roster) {
    throw Object.assign(new Error('Roster gagnant invalide'), { status: 400 })
  }

  const loserRosterId = winnerRosterId === match.first_roster
    ? match.second_roster
    : match.first_roster

  await prisma.game.create({
    data: {
      match_id: matchId,
      winner: winnerRosterId,
      loser: loserRosterId,
      started_at: new Date(),
      ended_at: new Date(),
    },
  })

  const games = await prisma.game.findMany({ where: { match_id: matchId } })
  const winsFirst = games.filter((g) => g.winner === match.first_roster).length
  const winsSecond = games.filter((g) => g.winner === match.second_roster).length
  const winThreshold = { BO1: 1, BO3: 2, BO5: 3 }[match.tournament.seriesFormat]

  const matchWinner =
    winsFirst >= winThreshold ? match.first_roster
    : winsSecond >= winThreshold ? match.second_roster
    : null

  if (matchWinner !== null) {
    const matchLoser = matchWinner === match.first_roster
      ? match.second_roster
      : match.first_roster
    await prisma.match.update({
      where: { id: matchId },
      data: { winner: matchWinner, loser: matchLoser, ended_at: new Date() },
    })
    await advanceWinnerInBracket(match.tournament.id, matchId, matchWinner)
  }

  return { games, matchWinner }
}

const advanceWinnerInBracket = async (tournamentId, completedMatchId, winnerRosterId) => {
  const cachedRaw = await redis.get(BRACKET_KEY(tournamentId))
  if (!cachedRaw) return

  const bracket = JSON.parse(cachedRaw)

  let completedRoundIdx = -1
  for (let r = 0; r < bracket.rounds.length; r++) {
    const idx = bracket.rounds[r].matches.findIndex((m) => m.matchId === completedMatchId)
    if (idx !== -1) {
      bracket.rounds[r].matches[idx].winner = winnerRosterId
      completedRoundIdx = r
      break
    }
  }

  if (completedRoundIdx === -1) return

  const currentRound = bracket.rounds[completedRoundIdx]
  const allDone = currentRound.matches.every((m) => m.winner !== null)

  if (allDone) {
    const winners = currentRound.matches.map((m) => m.winner)

    if (winners.length === 1) {
      await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'FINISHED' } })
    } else {
      const nextMatches = []
      for (let i = 0; i + 1 < winners.length; i += 2) {
        const match = await prisma.match.create({
          data: {
            first_roster: winners[i],
            second_roster: winners[i + 1],
            id_tournament: tournamentId,
          },
        })
        nextMatches.push({
          matchId: match.id,
          roster1: winners[i],
          roster2: winners[i + 1],
          winner: null,
        })
      }
      bracket.rounds.push({ round: completedRoundIdx + 2, matches: nextMatches })
    }
  }

  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
}