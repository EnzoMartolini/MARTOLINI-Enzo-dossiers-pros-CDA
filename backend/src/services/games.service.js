import { prisma } from '../../prisma/prisma.js'
import { advanceWinnerInBracket } from './bracket.service.js'

// ── Créer une game ─────────────────────────────────────────────────────────────
// Appelé automatiquement par createMatchService à la création d'un match
// et par checkAndAdvanceMatchService si le winThreshold n'est pas atteint

export const createGameService = async ({ matchId }) => {
  return prisma.game.create({
    data: {
      match_id: matchId,
      gameleagueoflegend: { create: {} },
    },
  })
}

// ── Détail d'une game ──────────────────────────────────────────────────────────

export const getGameByIdService = async (gameId) => {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      match: {
        select: {
          id: true,
          first_roster: true,
          second_roster: true,
          tournament: { select: { id: true, seriesFormat: true } },
        },
      },
      // Inclut les infos de l'équipe gagnante et perdante
      winner__game_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
      loser__game_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
    },
  })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })
  return game
}

// ── Soumettre le résultat d'une game ──────────────────────────────────────────
// Seul le capitaine d'un des rosters du match ou un admin peut soumettre
// Délègue la vérification de l'avancement du match à checkAndAdvanceMatchService

export const submitGameResultService = async ({ gameId, winnerRosterId, userId, userRole }) => {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      match: {
        include: {
          tournament: { select: { id: true, seriesFormat: true } },
        },
      },
    },
  })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })
  if (game.winner !== null) throw Object.assign(new Error('Cette game est déjà terminée'), { status: 409 })
  if (game.match.winner !== null) throw Object.assign(new Error('Ce match est déjà terminé'), { status: 409 })

  const match = game.match

  // Vérification des droits : admin bypass, sinon capitaine du roster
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
    if (!composition) throw Object.assign(new Error('Vous n\'êtes capitaine d\'aucun roster'), { status: 403 })
    if (!composition.is_captain) throw Object.assign(new Error('Seul le capitaine peut soumettre un score'), { status: 403 })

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

  // Enregistrement du résultat de la game
  const updatedGame = await prisma.game.update({
    where: { id: gameId },
    data: { winner: winnerRosterId, loser: loserRosterId },
  })

  // Délègue la vérification et l'avancement du match
  await checkAndAdvanceMatchService({
    matchId: match.id,
    tournamentId: match.tournament.id,
    seriesFormat: match.tournament.seriesFormat,
    firstRoster: match.first_roster,
    secondRoster: match.second_roster,
  })

  return updatedGame
}

// ── Vérification et avancement du match ───────────────────────────────────────
// Appelé après chaque submitGameResult
// Compte les victoires de chaque roster selon le format BO du tournoi
//   - winThreshold atteint → clôture le match + avance dans le bracket Redis
//   - winThreshold non atteint → crée la game suivante

export const checkAndAdvanceMatchService = async ({ matchId, tournamentId, seriesFormat, firstRoster, secondRoster }) => {
  const games = await prisma.game.findMany({ where: { match_id: matchId } })

  const winsFirst = games.filter((g) => g.winner === firstRoster).length
  const winsSecond = games.filter((g) => g.winner === secondRoster).length

  // Nombre de victoires nécessaires selon le format
  const winThreshold = { BO1: 1, BO3: 2, BO5: 3 }[seriesFormat]

  const matchWinner =
    winsFirst >= winThreshold ? firstRoster
    : winsSecond >= winThreshold ? secondRoster
    : null

  if (matchWinner !== null) {
    const matchLoser = matchWinner === firstRoster ? secondRoster : firstRoster

    // Clôture du match en base
    await prisma.match.update({
      where: { id: matchId },
      data: { winner: matchWinner, loser: matchLoser, ended_at: new Date() },
    })

    // Avancement dans le bracket Redis — crée les matchs du round suivant si besoin
    await advanceWinnerInBracket(tournamentId, matchId, matchWinner)
  } else {
    // winThreshold pas atteint → game suivante
    await createGameService({ matchId })
  }
}

// ── Supprimer une game (admin) ────────────────────────────────────────────────
// En cas d'erreur de saisie, l'admin peut supprimer une game
// Ne supprime pas le match associé

export const deleteGameService = async ({ gameId }) => {
  const game = await prisma.game.findUnique({ where: { id: gameId } })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })

  await prisma.game.delete({ where: { id: gameId } })
}