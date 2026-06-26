import { prisma } from '../../prisma/prisma.js'

export const getRegistrationService = async ({ tournamentId, userId }) => {
  const registration = await prisma.tournamentRegistration.findFirst({
    where: {
      id_tournament: tournamentId,
      roster: { team: { owner_id: userId } },
    },
    include: {
      roster: {
        include: {
          team: { select: { id: true, name: true, tag: true } },
          leagueoflegendroster: {
            include: { compositionleagueoflegendroster: {
              include: { profil_player: {
                include: { user: { select: { id: true, username: true } } }
              }}
            }}
          },
        },
      },
    },
  })

  if (!registration) throw Object.assign(new Error('Aucune inscription trouvée'), { status: 404 })

  return registration
}

export const registerRosterService = async ({ tournamentId, rosterId, userId, userRole }) => {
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
      leagueoflegendroster: { include: { compositionleagueoflegendroster: true } },
    },
  })
  if (!roster) throw Object.assign(new Error('Roster introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && roster.team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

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

export const updateRegistrationService = async ({ tournamentId, rosterId, userId, userRole }) => {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Impossible de modifier une inscription, le tournoi est lancé'), { status: 409 })
  }

  const current = await prisma.tournamentRegistration.findFirst({
    where: {
      id_tournament: tournamentId,
      roster: { team: { owner_id: userId } },
    },
  })
  if (!current) throw Object.assign(new Error('Aucune inscription trouvée'), { status: 404 })

  const newRoster = await prisma.roster.findUnique({
    where: { id: rosterId },
    include: {
      team: true,
      leagueoflegendroster: { include: { compositionleagueoflegendroster: true } },
    },
  })
  if (!newRoster) throw Object.assign(new Error('Roster introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && newRoster.team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const playerCount = newRoster.leagueoflegendroster?.compositionleagueoflegendroster?.length ?? 0
  if (playerCount !== 5) {
    throw Object.assign(new Error('Le roster doit avoir exactement 5 joueurs'), { status: 400 })
  }

  await prisma.tournamentRegistration.delete({
    where: { id_roster_id_tournament: { id_roster: current.id_roster, id_tournament: tournamentId } },
  })

  return prisma.tournamentRegistration.create({
    data: { id_roster: rosterId, id_tournament: tournamentId },
  })
}

export const cancelRegistrationService = async ({ tournamentId, userId }) => {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } })
  if (!tournament) throw Object.assign(new Error('Tournoi introuvable'), { status: 404 })
  if (tournament.status !== 'UPCOMING') {
    throw Object.assign(new Error('Impossible d\'annuler une inscription, le tournoi est lancé'), { status: 409 })
  }

  const registration = await prisma.tournamentRegistration.findFirst({
    where: {
      id_tournament: tournamentId,
      roster: { team: { owner_id: userId } },
    },
  })
  if (!registration) throw Object.assign(new Error('Aucune inscription trouvée'), { status: 404 })

  await prisma.tournamentRegistration.delete({
    where: { id_roster_id_tournament: { id_roster: registration.id_roster, id_tournament: tournamentId } },
  })
}