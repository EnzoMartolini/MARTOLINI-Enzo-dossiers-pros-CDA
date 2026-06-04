import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'

const BRACKET_KEY = (id) => `bracket:${id}`

export const createTournamentService = async ({
  format, seriesFormat, maxTeams, startDate, endTime, cashprize, participationPrice, userId,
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

  return prisma.tournament.create({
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
    include: { user: { select: { id: true, username: true } } },
  })
}

export const getTournamentsService = async ({ status, format, seriesFormat, participationPrice, cashprize, maxTeams } = {}) => {
  const where = {}

  if (status) where.status = status
  if (format) where.format = format
  if (seriesFormat) where.seriesFormat = seriesFormat
  if (maxTeams) where.max_teams = maxTeams
  if (participationPrice === 'true') where.participation_price = { not: null }
  if (participationPrice === 'false') where.participation_price = null
  if (cashprize === 'true') where.cashprize = { not: null }
  if (cashprize === 'false') where.cashprize = null

  return prisma.tournament.findMany({
    where,
    include: {
      user: { select: { id: true, username: true } },
      _count: { select: { tournamentregistration: true } },
    },
    orderBy: { start_date: 'asc' },
  })
}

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

export const updateTournamentService = async ({ id, data, userId }) => {
  if (!id) throw new Error('tournamentId requis')

  const tournament = await prisma.tournament.findUnique({ where: { id } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Impossible de modifier un tournoi déjà lancé'), { status: 409 })
  }

  if (!data?.startDate && !data?.endTime && !data?.maxTeams &&
      !data?.cashprize && !data?.participationPrice && !data?.format && !data?.seriesFormat) {
    throw new Error('Aucune donnée à modifier')
  }

  const now = new Date()
  if (data?.startDate && new Date(data.startDate) <= now) {
    throw Object.assign(new Error('La date de début doit être dans le futur'), { status: 400 })
  }
  if (data?.endTime && new Date(data.endTime) <= new Date(data.startDate ?? tournament.start_date)) {
    throw Object.assign(new Error('La date de fin doit être après la date de début'), { status: 400 })
  }
  const validMaxTeams = [4, 8, 16, 32]
  if (data?.maxTeams !== undefined && !validMaxTeams.includes(data.maxTeams)) {
    throw Object.assign(new Error('max_teams doit être 4, 8, 16 ou 32'), { status: 400 })
  }

  return prisma.tournament.update({
    where: { id },
    data: {
      ...(data?.format && { format: data.format }),
      ...(data?.seriesFormat && { seriesFormat: data.seriesFormat }),
      ...(data?.maxTeams && { max_teams: data.maxTeams }),
      ...(data?.startDate && { start_date: new Date(data.startDate) }),
      ...(data?.endTime && { end_time: new Date(data.endTime) }),
      ...(data?.cashprize !== undefined && { cashprize: data.cashprize }),
      ...(data?.participationPrice !== undefined && { participation_price: data.participationPrice }),
    },
    include: { user: { select: { id: true, username: true } } },
  })
}

export const deleteTournamentService = async ({ id, userId }) => {
  if (!id) throw new Error('tournamentId requis')

  const tournament = await prisma.tournament.findUnique({ where: { id } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Impossible de supprimer un tournoi déjà lancé'), { status: 409 })
  }

  const deleted = await prisma.tournament.delete({ where: { id } })
  return deleted
}

// ── Orchestrateur ─────────────────────────────────────────────────────────────

export const startTournamentService = async ({ tournamentId, userId }) => {
  const tournament = await validateAndStartService({ tournamentId, userId })
  const bracket = await generateBracketService({ tournament })
  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
  return bracket
}

// ── Validation + changement de statut ─────────────────────────────────────────

export const validateAndStartService = async ({ tournamentId, userId }) => {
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

  if (tournament.tournamentregistration.length < 4) {
    await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'CANCELLED' } })
    throw Object.assign(new Error('Tournoi annulé : moins de 4 équipes inscrites'), { status: 409 })
  }

  await prisma.tournament.update({ where: { id: tournamentId }, data: { status: 'ONGOING' } })

  return tournament
}

// ── Génération du bracket ─────────────────────────────────────────────────────

export const generateBracketService = async ({ tournament }) => {
  const rosterIds = tournament.tournamentregistration.map((r) => r.id_roster)
  const shuffled = [...rosterIds].sort(() => Math.random() - 0.5)

  const round1Matches = []
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    const match = await prisma.match.create({
      data: {
        first_roster: shuffled[i],
        second_roster: shuffled[i + 1],
        id_tournament: tournament.id,
      },
    })
    round1Matches.push({
      matchId: match.id,
      roster1: shuffled[i],
      roster2: shuffled[i + 1],
      winner: null,
    })
  }

  return {
    tournamentId: tournament.id,
    format: tournament.format,
    seriesFormat: tournament.seriesFormat,
    teams: tournament.tournamentregistration.map((r) => ({
      rosterId: r.id_roster,
      team: r.roster.team,
    })),
    rounds: [{ round: 1, matches: round1Matches }],
  }
}