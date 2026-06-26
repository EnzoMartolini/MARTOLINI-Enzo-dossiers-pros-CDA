import { prisma } from '../../prisma/prisma.js'
import { redis } from '../lib/redis.js'
import { BRACKET_KEY, generateBracketService } from './bracket.service.js'

// ── Créer un tournoi ──────────────────────────────────────────────────────────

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

// ── Tournois de l'utilisateur ─────────────────────────────────────────────────

export const getMyTournamentsService = async ({ userId }) => {
  return prisma.tournament.findMany({
    where: {
      tournamentregistration: {
        some: { roster: { team: { owner_id: userId } } },
      },
    },
    include: {
      user: { select: { id: true, username: true } },
      _count: { select: { tournamentregistration: true } },
    },
    orderBy: { start_date: 'asc' },
  })
}

// ── Liste des tournois avec filtres ───────────────────────────────────────────

export const getTournamentsService = async ({ status, format, seriesFormat, participationPrice, cashprize, maxTeams } = {}) => {
  const where = {}

  if (status) where.status = status
  if (format) where.format = format
  if (seriesFormat) where.seriesFormat = seriesFormat
  if (maxTeams) where.max_teams = maxTeams
  // Filtre booléen : true = a un prix, false = gratuit
  if (participationPrice === 'true') where.participation_price = { not: null }
  if (participationPrice === 'false') where.participation_price = null
  // Filtre booléen : true = a un cashprize, false = pas de cashprize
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

// ── Détail d'un tournoi + bracket Redis ───────────────────────────────────────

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

  // Récupère le bracket depuis Redis si disponible
  const cached = await redis.get(BRACKET_KEY(tournamentId))
  const bracket = cached ? JSON.parse(cached) : null

  return { ...tournament, bracket }
}

// ── Modifier un tournoi ───────────────────────────────────────────────────────
// Uniquement possible si le tournoi est encore UPCOMING

export const updateTournamentService = async ({ id, data, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('tournamentId requis'), { status: 400 })

  const tournament = await prisma.tournament.findUnique({ where: { id } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })

  // Admin bypass — pas de vérification d'ownership ni de statut
  if (userRole !== 'ADMIN') {
    if (tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
    if (tournament.status !== 'UPCOMING') {
      throw Object.assign(new Error('Impossible de modifier un tournoi déjà lancé'), { status: 409 })
    }
  }

  if (!data?.startDate && !data?.endTime && !data?.maxTeams &&
      !data?.cashprize && !data?.participationPrice && !data?.format && !data?.seriesFormat && !data?.status) {
    throw Object.assign(new Error('Aucune donnée à modifier'), { status: 400 })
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
      ...(data?.status && userRole === 'ADMIN' && { status: data.status }),
    },
    include: { user: { select: { id: true, username: true } } },
  })
}

// ── Supprimer un tournoi ──────────────────────────────────────────────────────
// Uniquement possible si le tournoi est encore UPCOMING

export const deleteTournamentService = async ({ id, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('tournamentId requis'), { status: 400 })

  const tournament = await prisma.tournament.findUnique({ where: { id } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Impossible de supprimer un tournoi déjà lancé'), { status: 409 })
  }

  return prisma.tournament.delete({ where: { id } })
}

// ── Clôturer un tournoi ───────────────────────────────────────────────────────
// Appelé par advanceWinnerInBracket quand la finale est terminée

export const closeTournamentService = async ({ tournamentId }) => {
  return prisma.tournament.update({
    where: { id: tournamentId },
    data: { status: 'FINISHED' },
  })
}

// ── Orchestrateur de démarrage ────────────────────────────────────────────────
// Valide, génère le bracket, met en cache Redis

export const startTournamentService = async ({ tournamentId, userId, userRole }) => {
  const tournament = await validateAndStartService({ tournamentId, userId, userRole })
  const bracket = await generateBracketService({ tournament })
  await redis.set(BRACKET_KEY(tournamentId), JSON.stringify(bracket))
  return bracket
}

// ── Validation + changement de statut ─────────────────────────────────────────
// Vérifie les conditions et passe le tournoi en ONGOING
// Si moins de 4 équipes → CANCELLED

export const validateAndStartService = async ({ tournamentId, userId, userRole }) => {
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
  if (userRole !== 'ADMIN' && tournament.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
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