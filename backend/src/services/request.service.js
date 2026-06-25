import { prisma } from '../../prisma/prisma.js'

export const joinRequestService = async ({ teamId, userId }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (team.owner_id === userId) {
    throw Object.assign(new Error('Vous êtes le capitaine de cette équipe'), { status: 409 })
  }

  const profil = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id_user: userId } })
  if (!profil) {
    throw Object.assign(new Error('Vous devez avoir un profil joueur pour rejoindre une équipe'), { status: 403 })
  }
  if (profil.team_id === teamId) {
    throw Object.assign(new Error('Vous êtes déjà membre de cette équipe'), { status: 409 })
  }

  const existing = await prisma.teamJoinRequest.findFirst({
    where: { id_user: userId, id_team: teamId, status: 'PENDING' },
  })
  if (existing) {
    throw Object.assign(new Error('Une demande est déjà en attente pour cette équipe'), { status: 409 })
  }

  return prisma.teamJoinRequest.create({
    data: { id_user: userId, id_team: teamId, sent_by: 'PLAYER' },
  })
}

export const invitePlayerService = async ({ teamId, targetUsername, ownerId }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (team.owner_id !== ownerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const target = await prisma.user.findUnique({ where: { username: targetUsername } })
  if (!target) throw Object.assign(new Error('Joueur introuvable'), { status: 404 })

  const existing = await prisma.teamJoinRequest.findFirst({
    where: { id_user: target.id, id_team: teamId, status: 'PENDING' },
  })
  if (existing) {
    throw Object.assign(new Error('Une invitation est déjà en attente pour ce joueur'), { status: 409 })
  }

  return prisma.teamJoinRequest.create({
    data: { id_user: target.id, id_team: teamId, sent_by: 'TEAM' },
  })
}

export const handleRequestService = async ({ requestId, userId, status }) => {
  const request = await prisma.teamJoinRequest.findUnique({ where: { id: requestId } })
  if (!request) throw Object.assign(new Error('Demande introuvable'), { status: 404 })
  if (request.status !== 'PENDING') {
    throw Object.assign(new Error('Cette demande a déjà été traitée'), { status: 409 })
  }

  if (request.sent_by === 'PLAYER') {
    // Demande du joueur → c'est l'owner qui répond
    const team = await prisma.team.findUnique({ where: { id: request.id_team } })
    if (team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  } else {
    // Invitation de l'owner → c'est le joueur qui répond
    if (request.id_user !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  }

  const updated = await prisma.teamJoinRequest.update({
    where: { id: requestId },
    data: { status },
  })

  if (status === 'ACCEPTED') {
    await prisma.profilPlayerLeagueOfLegend.update({
      where: { id_user: request.id_user },
      data: { team_id: request.id_team },
    })
  }

  return updated
}

export const getNotificationsService = async ({ userId }) => {
  // Invitations reçues : l'équipe a invité ce joueur
  const invitations = await prisma.teamJoinRequest.findMany({
    where: { id_user: userId, sent_by: 'TEAM', status: 'PENDING' },
    include: { team: { select: { id: true, name: true, tag: true } } },
    orderBy: { created_at: 'desc' },
  })

  // Demandes reçues : un joueur veut rejoindre l'équipe dont ce user est owner
  const myTeam = await prisma.team.findFirst({
    where: { owner_id: userId },
    select: { id: true, name: true, tag: true },
  })

  const joinRequests = myTeam
    ? await prisma.teamJoinRequest.findMany({
        where: { id_team: myTeam.id, sent_by: 'PLAYER', status: 'PENDING' },
        include: { user: { select: { id: true, username: true } } },
        orderBy: { created_at: 'desc' },
      })
    : []

  return {
    invitations: invitations.map((r) => ({
      id:         r.id,
      type:       'TEAM_INVITE',
      team:       r.team,
      created_at: r.created_at,
    })),
    joinRequests: joinRequests.map((r) => ({
      id:         r.id,
      type:       'JOIN_REQUEST',
      user:       r.user,
      team:       myTeam,
      created_at: r.created_at,
    })),
  }
}

export const cancelRequestService = async ({ requestId, userId }) => {
  const request = await prisma.teamJoinRequest.findUnique({ where: { id: requestId } })
  if (!request) throw Object.assign(new Error('Demande introuvable'), { status: 404 })
  if (request.status !== 'PENDING') {
    throw Object.assign(new Error('Impossible d\'annuler une demande déjà traitée'), { status: 409 })
  }

  if (request.sent_by === 'PLAYER') {
    // Le joueur annule sa propre demande
    if (request.id_user !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  } else {
    // L'owner annule son invitation
    const team = await prisma.team.findUnique({ where: { id: request.id_team } })
    if (team.owner_id !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  }

  await prisma.teamJoinRequest.delete({ where: { id: requestId } })
}