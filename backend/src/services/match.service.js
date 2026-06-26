import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'
import { BRACKET_KEY, advanceWinnerInBracket } from './bracket.service.js'
import { createGameService, submitGameResultService } from './games.service.js'
// Note : dépendance circulaire intentionnelle et fonctionnelle en ESM
// match → game → bracket → match
// Les fonctions sont appelées au runtime, pas à l'initialisation des modules

// ── Détail d'un match ─────────────────────────────────────────────────────────

export const getMatchByIdService = async (matchId) => {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      first_roster_rel: {
        include: {
          team: { select: { id: true, name: true, tag: true } },
          leagueoflegendroster: {
            include: {
              compositionleagueoflegendroster: {
                include: { profil_player: { include: { user: { select: { id: true, username: true } } } } },
              },
            },
          },
        },
      },
      second_roster_rel: {
        include: {
          team: { select: { id: true, name: true, tag: true } },
          leagueoflegendroster: {
            include: {
              compositionleagueoflegendroster: {
                include: { profil_player: { include: { user: { select: { id: true, username: true } } } } },
              },
            },
          },
        },
      },
      winner_match_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
      tournament: { select: { id: true, seriesFormat: true, status: true } },
      game: {
        orderBy: { id: 'asc' },
        include: {
          gameleagueoflegend: {
            include: {
              pick: { include: { champion: true }, orderBy: { order: 'asc' } },
              ban:  { include: { champion: true }, orderBy: { order: 'asc' } },
            },
          },
        },
      },
    },
  })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })
  return match
}

// ── Sauvegarder le draft (picks/bans) d'une game ─────────────────────────────

export const saveDraftService = async ({ matchId, bluePicks, redPicks, blueBans, redBans }) => {
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: {
      game: { include: { gameleagueoflegend: true } },
      first_roster_rel:  { include: { leagueoflegendroster: true } },
      second_roster_rel: { include: { leagueoflegendroster: true } },
    },
  })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })

  const blueLolRosterId = match.first_roster_rel.leagueoflegendroster?.id
  const redLolRosterId  = match.second_roster_rel.leagueoflegendroster?.id
  if (!blueLolRosterId || !redLolRosterId) {
    throw Object.assign(new Error('Rosters LoL introuvables pour ce match'), { status: 400 })
  }

  // Réutiliser la game existante sans gagnant, ou en créer une nouvelle
  let game = match.game.find((g) => g.winner === null) ?? null
  if (!game) {
    game = await prisma.game.create({ data: { match_id: matchId, started_at: new Date() } })
  }

  // Éviter les doublons si déjà soumis
  if (game.gameleagueoflegend) return { gameId: game.id }
  await prisma.gameLeagueOfLegend.create({ data: { game_id: game.id } })

  const upsertChamp = (riotId) =>
    prisma.champion.upsert({
      where:  { riot_id: riotId },
      update: {},
      create: {
        riot_id: riotId,
        name:    riotId,
        img_url: `https://ddragon.leagueoflegends.com/cdn/15.1.1/img/champion/${riotId}.png`,
      },
    })

  for (let i = 0; i < (bluePicks ?? []).length; i++) {
    const c = await upsertChamp(bluePicks[i])
    await prisma.pick.create({ data: { order: i + 1, champion_id: c.id, roster_id: blueLolRosterId, game_id: game.id } })
  }
  for (let i = 0; i < (redPicks ?? []).length; i++) {
    const c = await upsertChamp(redPicks[i])
    await prisma.pick.create({ data: { order: i + 1, champion_id: c.id, roster_id: redLolRosterId, game_id: game.id } })
  }
  for (let i = 0; i < (blueBans ?? []).filter(Boolean).length; i++) {
    const c = await upsertChamp(blueBans.filter(Boolean)[i])
    await prisma.ban.create({ data: { order: i + 1, champion_id: c.id, roster_id: blueLolRosterId, game_id: game.id } })
  }
  for (let i = 0; i < (redBans ?? []).filter(Boolean).length; i++) {
    const c = await upsertChamp(redBans.filter(Boolean)[i])
    await prisma.ban.create({ data: { order: i + 1, champion_id: c.id, roster_id: redLolRosterId, game_id: game.id } })
  }

  return { gameId: game.id }
}

// ── Liste des matchs d'un tournoi ─────────────────────────────────────────────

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

export const getTeamMatchesService = async (teamId) => {
  return prisma.match.findMany({
    where: {
      OR: [
        { first_roster_rel:  { id_team: teamId } },
        { second_roster_rel: { id_team: teamId } },
      ],
      winner: { not: null },
    },
    include: {
      first_roster_rel:    { include: { team: { select: { id: true, name: true, tag: true } } } },
      second_roster_rel:   { include: { team: { select: { id: true, name: true, tag: true } } } },
      winner_match_roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
      tournament:          { select: { id: true } },
    },
    orderBy: { id: 'desc' },
  })
}

// ── Création d'un match ───────────────────────────────────────────────────────
// Appelé par generateBracketService et advanceWinnerInBracket
// Crée automatiquement la game 1 du match via createGameService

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

  // Création automatique de la game 1 du match
  await createGameService({ matchId: match.id })

  return match
}

// ── Correction du résultat (admin) ────────────────────────────────────────────
// Permet à l'admin de corriger un résultat erroné
// Met à jour le bracket Redis en conséquence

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

  // Mise à jour du bracket Redis
  await advanceWinnerInBracket(match.id_tournament, matchId, winnerRosterId)

  return updated
}

// ── Suppression d'un match (admin) ────────────────────────────────────────────
// En cas de match invalide (ex: équipe inscrite en double)
// Retire également le match du bracket Redis

export const deleteMatchService = async ({ matchId }) => {
  const match = await prisma.match.findUnique({ where: { id: matchId } })
  if (!match) throw Object.assign(new Error('Match introuvable'), { status: 404 })

  // Retrait du match du bracket Redis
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

// ── Génération manuelle du round suivant (admin, urgence) ─────────────────────
// Utilisé si advanceWinnerInBracket a échoué automatiquement
// Vérifie que tous les matchs du round en cours sont terminés avant de générer

export const generateNextRoundService = async ({ tournamentId }) => {
  const cachedRaw = await redis.get(BRACKET_KEY(tournamentId))
  if (!cachedRaw) throw Object.assign(new Error('Bracket introuvable'), { status: 404 })

  const bracket = JSON.parse(cachedRaw)
  const lastRound = bracket.rounds[bracket.rounds.length - 1]

  // Bloque si des matchs sont encore en cours
  const allDone = lastRound.matches.every((m) => m.winner !== null)
  if (!allDone) {
    throw Object.assign(new Error('Le round en cours n\'est pas terminé'), { status: 409 })
  }

  const winners = lastRound.matches.map((m) => m.winner)
  if (winners.length === 1) {
    throw Object.assign(new Error('Le tournoi est déjà en finale'), { status: 409 })
  }

  // Création des matchs du round suivant, chacun avec sa game 1
  const nextMatches = []
  for (let i = 0; i + 1 < winners.length; i += 2) {
    const match = await createMatchService({
      tournamentId,
      firstRosterId: winners[i],
      secondRosterId: winners[i + 1],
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