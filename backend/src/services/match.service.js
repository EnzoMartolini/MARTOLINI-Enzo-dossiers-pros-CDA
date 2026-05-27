import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const BRACKET_KEY = (id) => `bracket:${id}`

// ── Détail d'un match ─────────────────────────────────────────────────────────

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

// ── Soumettre le résultat d'une game ─────────────────────────────────────────
// RG-039 : capitaine only
// RG-040 : match déjà terminé = bloqué
// RG-041 : victoires selon format BO
// RG-043 : cache Redis invalidé

export const submitGameResultService = async ({ matchId, winnerRosterId, userId }) => {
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

  // RG-039 : vérifier que l'user est capitaine d'un des rosters du match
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

  if (winnerRosterId !== match.first_roster && winnerRosterId !== match.second_roster) {
    throw Object.assign(new Error('Roster gagnant invalide'), { status: 400 })
  }

  const loserRosterId = winnerRosterId === match.first_roster ? match.second_roster : match.first_roster

  await prisma.game.create({
    data: {
      match_id: matchId,
      winner: winnerRosterId,
      loser: loserRosterId,
      started_at: new Date(),
      ended_at: new Date(),
    },
  })

  // RG-041 : compter les victoires et déterminer si le match est terminé
  const games = await prisma.game.findMany({ where: { match_id: matchId } })
  const winsFirst = games.filter((g) => g.winner === match.first_roster).length
  const winsSecond = games.filter((g) => g.winner === match.second_roster).length
  const winThreshold = { BO1: 1, BO3: 2, BO5: 3 }[match.tournament.seriesFormat]

  const matchWinner =
    winsFirst >= winThreshold ? match.first_roster
    : winsSecond >= winThreshold ? match.second_roster
    : null

  if (matchWinner !== null) {
    const matchLoser = matchWinner === match.first_roster ? match.second_roster : match.first_roster
    await prisma.match.update({
      where: { id: matchId },
      data: { winner: matchWinner, loser: matchLoser, ended_at: new Date() },
    })
    await advanceWinnerInBracket(match.tournament.id, matchId, matchWinner)
  }

  return { games, matchWinner }
}

// ── Avance le gagnant dans le bracket Redis ────────────────────────────────────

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
      // Finale terminée
      await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'FINISHED' } })
    } else {
      // Créer les matchs du round suivant
      const nextMatches = []
      for (let i = 0; i + 1 < winners.length; i += 2) {
        const match = await prisma.match.create({
          data: {
            first_roster: winners[i],
            second_roster: winners[i + 1],
            id_tournament: tournamentId,
          },
        })
        nextMatches.push({ matchId: match.id, roster1: winners[i], roster2: winners[i + 1], winner: null })
      }
      bracket.rounds.push({ round: completedRoundIdx + 2, matches: nextMatches })
    }
  }

  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
}
