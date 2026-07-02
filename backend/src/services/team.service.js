import { prisma } from '../../prisma/prisma.js'

export const createTeamService = async ({ name, tag, userId }) => {
  const existing = await prisma.team.findFirst({
    where: { OR: [{ name }, { tag }] },
  })
  if (existing) {
    const message = existing.name === name ? 'Ce nom d\'équipe est déjà pris' : 'Ce tag est déjà pris'
    throw Object.assign(new Error(message), { status: 409 })
  }

  const alreadyOwner = await prisma.team.findUnique({ where: { owner_id: userId } })
  if (alreadyOwner) {
    throw Object.assign(new Error('Vous êtes déjà owner d\'une équipe'), { status: 409 })
  }

  const team = await prisma.team.create({
    data: {
      name,
      tag: tag.toUpperCase(),
      game: 'LEAGUE_OF_LEGENDS',
      owner_id: userId,
    },
  })

  await prisma.profilPlayerLeagueOfLegend.updateMany({
    where: { id_user: userId },
    data: { team_id: team.id },
  })

  return getTeamByIdService(team.id)
}

export const getMyTeamsService = async (userId) => {
  const teams = await prisma.team.findMany({
    where: {
      OR: [
        { owner_id: userId },
        { profilplayerleagueoflegend: { some: { id_user: userId } } },
      ],
    },
    include: {
      user: { select: { id: true, username: true } },
      profilplayerleagueoflegend: {
        select: { id: true, role: true, rank: true, user: { select: { id: true, username: true } } },
      },
      teamjoinrequest: {
        where: { status: 'PENDING' },
        include: { user: { select: { id: true, username: true } } },
      },
    },
  })

  return teams.map(formatTeam)
}

export const getTeamsService = async ({ search } = {}) => {
  const teams = await prisma.team.findMany({
    where: search
      ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { tag: { contains: search, mode: 'insensitive' } }] }
      : undefined,
    include: {
      user: { select: { id: true, username: true } },
      profilplayerleagueoflegend: {
        select: { id: true, role: true, rank: true, user: { select: { id: true, username: true } } },
      },
    },
    orderBy: { created_at: 'desc' },
  })

  return teams.map(formatTeam)
}

export const getTeamByIdService = async (teamId) => {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      user: { select: { id: true, username: true } },
      profilplayerleagueoflegend: {
        select: { id: true, role: true, rank: true, user: { select: { id: true, username: true } } },
      },
      teamjoinrequest: {
        where: { status: 'PENDING' },
        include: { user: { select: { id: true, username: true } } },
      },
    },
  })

  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })

  return formatTeam(team)
}

export const updateTeamService = async ({ id, data, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('teamId requis'), { status: 400 })
  if (!data?.name && !data?.game && !data?.tag) throw Object.assign(new Error('Aucune donnée à modifier'), { status: 400 })

  const team = await prisma.team.findUnique({ where: { id } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  return prisma.team.update({
    where: { id },
    data: {
      ...(data?.name && { name: data.name }),
      ...(data?.tag && { tag: data.tag }),
      ...(data?.game && { game: data.game }),
    },
  })
}

export const deleteTeamService = async ({ id, userId, userRole }) => {
  if (!id) throw Object.assign(new Error('teamId requis'), { status: 400 })

  const team = await prisma.team.findUnique({ where: { id } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (userRole !== 'ADMIN' && team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  return prisma.team.delete({ where: { id } })
}

export const kickMemberService = async ({ teamId, targetUsername, ownerId, ownerRole }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (ownerRole !== 'ADMIN' && team.owner_id !== ownerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const target = await prisma.user.findUnique({
    where: { username: targetUsername },
    include: { profilplayerleagueoflegend: true },
  })
  if (!target) throw Object.assign(new Error('Joueur introuvable'), { status: 404 })
  if (target.id === ownerId) {
    throw Object.assign(new Error('Transférez le rôle d\'owner avant de quitter l\'équipe'), { status: 400 })
  }

  const profil = target.profilplayerleagueoflegend
  if (!profil || profil.team_id !== teamId) {
    throw Object.assign(new Error('Ce joueur n\'est pas membre de votre équipe'), { status: 404 })
  }

  await prisma.profilPlayerLeagueOfLegend.update({
    where: { id: profil.id },
    data: { team_id: null },
  })
}

export const transferOwnerService = async ({ teamId, newOwnerUsername, currentOwnerId, currentOwnerRole }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (currentOwnerRole !== 'ADMIN' && team.owner_id !== currentOwnerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const newOwner = await prisma.user.findUnique({
    where: { username: newOwnerUsername },
    include: { profilplayerleagueoflegend: true },
  })
  if (!newOwner) throw Object.assign(new Error('Joueur introuvable'), { status: 404 })

  const isMember = newOwner.profilplayerleagueoflegend?.team_id === teamId
  if (!isMember) {
    throw Object.assign(new Error('Ce joueur n\'est pas membre de l\'équipe'), { status: 400 })
  }

  const updated = await prisma.team.update({
    where: { id: teamId },
    data: { owner_id: newOwner.id },
    include: { user: { select: { id: true, username: true } } },
  })

  return updated
}

const formatTeam = (team) => ({
  id: team.id,
  name: team.name,
  tag: team.tag,
  game: team.game,
  created_at: team.created_at,
  owner: team.user,
  memberCount: team.profilplayerleagueoflegend?.length ?? 0,
  members: team.profilplayerleagueoflegend ?? [],
  pendingRequests: team.teamjoinrequest ?? [],
})