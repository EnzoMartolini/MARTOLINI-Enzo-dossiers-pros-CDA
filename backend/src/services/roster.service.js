import { prisma } from '../../prisma/prisma.js'

// ── Créer un roster LoL pour une équipe ───────────────────────────────────────
// RG-015 : owner only
// RG-016 : lié à un jeu (LoL)

export const createRosterService = async ({ teamId, name, userId, userRole }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const nameTaken = await prisma.leagueOfLegendRoster.findUnique({ where: { name } })
  if (nameTaken) throw Object.assign(new Error('Ce nom de roster est déjà pris'), { status: 409 })

  const roster = await prisma.roster.create({
    data: {
      id_team: teamId,
      leagueoflegendroster: {
        create: { name },
      },
    },
    include: {
      leagueoflegendroster: {
        include: { compositionleagueoflegendroster: true },
      },
    },
  })

  return roster
}

// ── Liste des rosters d'une équipe ────────────────────────────────────────────

export const getRostersByTeamIdService = async (teamId) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })

  return prisma.roster.findMany({
    where: { id_team: teamId },
    include: {
      leagueoflegendroster: {
        include: {
          compositionleagueoflegendroster: {
            include: {
              profil_player: {
                include: { user: { select: { id: true, username: true } } },
              },
            },
          },
        },
      },
    },
  })
}

export const updateRosterService = async ({rosterId, data}) => {

  if (!rosterId) throw Object.assign(new Error('rosterId requis'), { status: 400 })
  if (!data?.name) throw Object.assign(new Error('Aucune donnée à modifier'), { status: 400 })

  const team = await prisma.leagueOfLegendRoster.update({
    where: {id: rosterId},
    data: {
      ...(data?.name && { name: data.name})
    },
  });

  return team;
}

export const deleteRosterService = async ({rosterId}) => {
  if (!rosterId) throw Object.assign(new Error('rosterId requis'), { status: 400 })

    const roster = await prisma.leagueOfLegendRoster.delete({
      where: { id: rosterId}
    })

    return roster
}
// ── Ajouter un joueur au roster ───────────────────────────────────────────────
// RG-023 : owner only
// RG-024 : 1 seul roster par jeu à la fois (on vérifie que le joueur n'est pas dans un autre roster actif)
// RG-025 : 1 capitaine par roster

export const addPlayerToRosterService = async ({ teamId, rosterId, profilId, isCaptain, userId, userRole }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const roster = await prisma.roster.findUnique({
    where: { id: rosterId },
    include: {
      leagueoflegendroster: {
        include: { compositionleagueoflegendroster: true },
      },
    },
  })
  if (!roster || roster.id_team !== teamId) throw Object.assign(new Error('Roster introuvable'), { status: 404 })

  const lolRoster = roster.leagueoflegendroster
  if (!lolRoster) throw Object.assign(new Error('Roster LoL introuvable'), { status: 404 })

  const profil = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id: profilId } })
  if (!profil) throw Object.assign(new Error('Profil joueur introuvable'), { status: 404 })
  if (profil.team_id !== teamId) throw Object.assign(new Error('Ce joueur n\'est pas membre de votre équipe'), { status: 400 })

  const alreadyIn = lolRoster.compositionleagueoflegendroster.find(
    (c) => c.id_profil_player === profilId,
  )
  if (alreadyIn) throw Object.assign(new Error('Ce joueur est déjà dans ce roster'), { status: 409 })

  // RG-025 : 1 seul capitaine
  if (isCaptain) {
    const existingCaptain = lolRoster.compositionleagueoflegendroster.find((c) => c.is_captain)
    if (existingCaptain) {
      throw Object.assign(new Error('Ce roster a déjà un capitaine'), { status: 409 })
    }
  }

  return prisma.compositionLeagueOfLegendRoster.create({
    data: {
      id_profil_player: profilId,
      id_roster: lolRoster.id,
      is_captain: isCaptain ?? false,
    },
  })
}

// ── Retirer un joueur du roster ───────────────────────────────────────────────

export const removePlayerFromRosterService = async ({ teamId, rosterId, profilId, userId, userRole }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const roster = await prisma.roster.findUnique({
    where: { id: rosterId },
    include: { leagueoflegendroster: true },
  })
  if (!roster || roster.id_team !== teamId) throw Object.assign(new Error('Roster introuvable'), { status: 404 })

  const composition = await prisma.compositionLeagueOfLegendRoster.findUnique({
    where: { id_profil_player: profilId },
  })
  if (!composition || composition.id_roster !== roster.leagueoflegendroster?.id) {
    throw Object.assign(new Error('Ce joueur n\'est pas dans ce roster'), { status: 404 })
  }

  await prisma.compositionLeagueOfLegendRoster.delete({
    where: { id_profil_player: profilId },
  })
}
