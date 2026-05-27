import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const BRACKET_KEY = (id) => `bracket:${id}`

// ── Créer un tournoi ──────────────────────────────────────────────────────────
// RG-028 : start_date dans le futur
// RG-029 : end_time > start_date

export const createTournamentService = async ({
  format,
  seriesFormat,
  maxTeams,
  startDate,
  endTime,
  cashprize,
  participationPrice,
  userId,
}) => {
  const now = new Date()

  if (new Date(startDate) <= now) {
    throw Object.assign(new Error('La date de début doit être dans le futur'), { status: 400 })
  }
  if (new Date(endTime) <= new Date(startDate)) {
    throw Object.assign(new Error('La date de fin doit être après la date de début'), { status: 400 })
  }

  const validMaxTeams = [4, 8, 16, 32]
  if (maxTeams !== undefined && !validMaxTeams.includes(maxTeams)) {
    throw Object.assign(new Error('max_teams doit être 4, 8, 16 ou 32'), { status: 400 })
  }

  const tournament = await prisma.tournament.create({
    data: {
      format,
      seriesFormat,
      max_teams: maxTeams ?? 8,
      start_date: new Date(startDate),
      end_time: new Date(endTime),
      cashprize: cashprize ?? null,
      participation_price: participationPrice ?? null,
      owner_id: userId,
    },
    include: {
      user: { select: { id: true, username: true } },
    },
  })

  return tournament
}

// ── Liste des tournois ────────────────────────────────────────────────────────

export const getTournamentsService = async ({ status } = {}) => {
  return prisma.tournament.findMany({
    where: status ? { status } : undefined,
    include: {
      user: { select: { id: true, username: true } },
      _count: { select: { tournamentregistration: true } },
    },
    orderBy: { start_date: 'asc' },
  })
}

// ── Détail d'un tournoi + bracket Redis ───────────────────────────────────────
// RG-042 : servi depuis cache
// RG-044 : accessible sans connexion

export const getTournamentByIdService = async (tournamentId) => {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      user: { select: { id: true, username: true } },
      tournamentregistration: {
        include: {
          roster: {
            include: {
              team: { select: { id: true, name: true, tag: true } },
              leagueoflegendroster: { select: { id: true, name: true } },
            },
          },
        },
      },
      _count: { select: { tournamentregistration: true } },
    },
  })

  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })

  const cached = await redis.get(BRACKET_KEY(tournamentId))
  const bracket = cached ? JSON.parse(cached) : null

  return { ...tournament, bracket }
}

// ── Inscrire un roster ────────────────────────────────────────────────────────
// RG-031 : owner only
// RG-032 : exactement 5 joueurs dans le roster
// RG-033 : 1 inscription par tournoi
// RG-034 : fermé si max_teams atteint ou pas UPCOMING

export const registerRosterService = async ({ tournamentId, rosterId, userId }) => {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: { _count: { select: { tournamentregistration: true } } },
  })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })

  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Les inscriptions sont fermées'), { status: 409 })
  }
  if (tournament.max_teams && tournament._count.tournamentregistration >= tournament.max_teams) {
    throw Object.assign(new Error('Le tournoi est complet'), { status: 409 })
  }

  const roster = await prisma.roster.findUnique({
    where: { id: rosterId },
    include: {
      team: true,
      leagueoflegendroster: {
        include: { compositionleagueoflegendroster: true },
      },
    },
  })
  if (!roster) throw Object.assign(new Error('Roster introuvable'), { status: 404 })
  if (roster.team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const playerCount = roster.leagueoflegendroster?.compositionleagueoflegendroster?.length ?? 0
  if (playerCount !== 5) {
    throw Object.assign(new Error('Le roster doit avoir exactement 5 joueurs'), { status: 400 })
  }

  const existing = await prisma.tournamentRegistration.findFirst({
    where: { id_roster: rosterId, id_tournament: tournamentId },
  })
  if (existing) throw Object.assign(new Error('Ce roster est déjà inscrit à ce tournoi'), { status: 409 })

  return prisma.tournamentRegistration.create({
    data: { id_roster: rosterId, id_tournament: tournamentId },
  })
}

// ── Lancer le tournoi + générer le bracket ────────────────────────────────────
// RG-035 : >= 4 équipes → ONGOING, sinon CANCELLED
// RG-037 : bracket mis en cache Redis

export const startTournamentService = async ({ tournamentId, userId }) => {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      tournamentregistration: {
        include: {
          roster: { include: { team: { select: { id: true, name: true, tag: true } } } },
        },
      },
    },
  })

  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Ce tournoi ne peut plus être lancé'), { status: 409 })
  }

  const registrations = tournament.tournamentregistration

  if (registrations.length < 4) {
    await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'CANCELLED' } })
    throw Object.assign(new Error('Tournoi annulé : moins de 4 équipes inscrites'), { status: 409 })
  }

  const rosterIds = registrations.map((r) => r.id_roster)
  const shuffled = [...rosterIds].sort(() => Math.random() - 0.5)

  const round1Matches = []
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const match = await prisma.match.create({
      data: {
        first_roster: shuffled[i],
        second_roster: shuffled[i + 1],
        id_tournament: tournamentId,
      },
    })
    round1Matches.push({ matchId: match.id, roster1: shuffled[i], roster2: shuffled[i + 1], winner: null })
  }

  await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'ONGOING' } })

  const bracket = {
    tournamentId,
    format: tournament.format,
    seriesFormat: tournament.seriesFormat,
    teams: registrations.map((r) => ({ rosterId: r.id_roster, team: r.roster.team })),
    rounds: [{ round: 1, matches: round1Matches }],
  }

  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))

  return bracket
}
