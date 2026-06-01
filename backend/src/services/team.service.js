import { prisma } from '../../prisma/prisma.js'

// ── Créer une équipe ──────────────────────────────────────────────────────────
// RG-011 : tag 2–5 chars majuscules unique
// RG-012 : nom 3–50 chars unique
// RG-013 : pas besoin de profil joueur
// RG-014 : un user ne peut être owner que d'une seule équipe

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
    include: { user: { select: { id: true, username: true } } },
  })

  return team
}

// ── Liste des équipes ─────────────────────────────────────────────────────────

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

// ── Détail d'une équipe ───────────────────────────────────────────────────────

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
export const updateTeamService = async ({id, data}) => {

  if (!id) throw new Error("teamId requis");

  if (!data?.name && !data?.game && !data?.tag) {  
  throw new Error("Aucune donnée à modifier");
  }

  const team = await prisma.team.update({
    where: {id: id},
    data: {
      ...(data?.name && { name: data.name}),
      ...(data?.tag && { tag: data.tag }),
      ...(data?.game && { game: data.game })
    },
  });

  return team;

}

export const deleteTeamService = async ({id}) => {
  if (!id) throw new Error("teamId requis")

    const team = await prisma.team.delete({
      where: { id: id}
    })

    return team
}

// ── Joueur postule à une équipe ───────────────────────────────────────────────
// RG-020 : doit avoir un profil joueur

export const joinRequestService = async ({ teamId, userId }) => {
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

  const request = await prisma.teamJoinRequest.create({
    data: { id_user: userId, id_team: teamId, sent_by: 'PLAYER' },
  })

  return request
}

// ── Owner invite un joueur ────────────────────────────────────────────────────
// RG-017 : owner only
// RG-018 : une seule invitation PENDING par équipe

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

  const request = await prisma.teamJoinRequest.create({
    data: { id_user: target.id, id_team: teamId, sent_by: 'TEAM' },
  })

  return request
}

// ── Owner accepte ou rejette une demande ─────────────────────────────────────
// RG-019 / RG-021 : si acceptée → profil joueur rejoint l'équipe (team_id mis à jour)

export const handleRequestService = async ({ requestId, teamId, ownerId, status }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (team.owner_id !== ownerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

  const request = await prisma.teamJoinRequest.findUnique({ where: { id: requestId } })
  if (!request || request.id_team !== teamId) {
    throw Object.assign(new Error('Demande introuvable'), { status: 404 })
  }
  if (request.status !== 'PENDING') {
    throw Object.assign(new Error('Cette demande a déjà été traitée'), { status: 409 })
  }

  const updated = await prisma.teamJoinRequest.update({
    where: { id: requestId },
    data: { status },
  })

  if (status === 'ACCEPTED') {
    await prisma.profilPlayerLeagueOfLegend.update({
      where: { id_user: request.id_user },
      data: { team_id: teamId },
    })
  }

  return updated
}

// ── Joueur annule sa propre demande ───────────────────────────────────────────

export const cancelRequestService = async ({ requestId, userId }) => {
  const request = await prisma.teamJoinRequest.findUnique({ where: { id: requestId } })
  if (!request) throw Object.assign(new Error('Demande introuvable'), { status: 404 })
  if (request.id_user !== userId) throw Object.assign(new Error('Accès interdit'), { status: 403 })
  if (request.status !== 'PENDING') {
    throw Object.assign(new Error('Impossible d\'annuler une demande déjà traitée'), { status: 409 })
  }

  await prisma.teamJoinRequest.delete({ where: { id: requestId } })
}

// ── Owner exclut un membre ────────────────────────────────────────────────────
// RG-050 : owner only
// RG-051 : owner ne peut pas se retirer lui-même

export const kickMemberService = async ({ teamId, targetUsername, ownerId }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (team.owner_id !== ownerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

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

// ── Transfert du rôle d'owner ─────────────────────────────────────────────────
// RG-051 : owner ne peut pas quitter sans transférer

export const transferOwnerService = async ({ teamId, newOwnerUsername, currentOwnerId }) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } })
  if (!team) throw Object.assign(new Error('Équipe introuvable'), { status: 404 })
  if (team.owner_id !== currentOwnerId) throw Object.assign(new Error('Accès interdit'), { status: 403 })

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

// ── Helper ────────────────────────────────────────────────────────────────────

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
