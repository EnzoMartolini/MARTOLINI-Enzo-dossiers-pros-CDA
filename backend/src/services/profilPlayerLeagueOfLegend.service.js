import { prisma } from "../../prisma/prisma.js";

export const createProfilPlayerLeagueOfLegendService = async ({ userId, puuid, role, rank }) => {
  if (!userId || !puuid || !role || !rank) throw new Error('userId requis');

  const existing = await prisma.profilPlayerLeagueOfLegend.findFirst({
    where: {id_user: userId}
  });

if (existing) throw new Error("Profil de joueur déjà existant");

  const profilPlayer = await prisma.profilPlayerLeagueOfLegend.create({
    data: {id_user: userId, puuid, role, rank}
  });

  return profilPlayer;
};

export const getProfilPlayerLeagueOfLegendServiceById = async ({ profilPlayerId }) => {
  if(!profilPlayerId ) throw new Error ('profilPlayerId requis');

  const profilPlayer = profilPlayerId
    ? await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id: profilPlayerId } })
    : await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id_user: userId } });
  
  if (!profilPlayer) {
    throw new Error('Utilisateur introuvable');
  }

  return profilPlayer;
}

export const updateProfilPlayerLeagueOfLegendService = async ({ profilPlayerId, data}) => {

  if (!profilPlayerId) throw new Error("profilPlayerId requis");

  if (!data?.puuid && !data?.role && !data.rank) {
    throw new Error("Aucune donnée à modifier");
  }

  const profilPlayer = await prisma.profilPlayerLeagueOfLegend.update({
    where: {id: profilPlayerId},
    data: {
      ...(data?.puuid && { puuid: data.puuid}),
      ...(data?.role && { role: data.role}),
      ...(data?.rank && { rank: data.rank}),
    },
  });

  return profilPlayer

};

export const deleteProfilPlayerLeagueOfLegendService = async ({profilPlayerId}) => {
  
  if (!profilPlayerId) throw new Error("profilPlayerId requis")

    const profilPlayer = await prisma.profilPlayerLeagueOfLegend.delete({
      where: { id: profilPlayerId}
    })

    return profilPlayer
}

export const getMyProfilPlayerService = async (userId) => {
  return prisma.profilPlayerLeagueOfLegend.findUnique({
    where: { id_user: userId },
    include: { team: { select: { id: true, name: true, tag: true, owner_id: true } } },
  })
}

export const upsertMyProfilPlayerService = async ({ userId, puuid, role, rank }) => {
  if (!userId) throw new Error('userId requis')
  if (!puuid || !role) throw new Error('puuid et role requis')

  const conflict = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { puuid } })
  if (conflict && conflict.id_user !== userId) {
    throw Object.assign(new Error('Ce compte League of Legends est déjà lié à un autre utilisateur'), { status: 409 })
  }

  return prisma.profilPlayerLeagueOfLegend.upsert({
    where:  { id_user: userId },
    create: { id_user: userId, puuid, role: role.toUpperCase(), rank: rank ?? '' },
    update: { puuid, role: role.toUpperCase(), rank: rank ?? '' },
  })
}

export const getProfilPlayerLeagueOfLegendService = async ({ search, page = 1, limit = 20 }) => {

  const where = {}
  if (search?.role)     where.role = search.role.toUpperCase()
  if (search?.rank)     where.rank = { contains: search.rank, mode: 'insensitive' }
  if (search?.team_id)  where.team_id = parseInt(search.team_id)
  if (search?.username) where.user = { username: { contains: search.username, mode: 'insensitive' } }

  const profilPlayer = await prisma.profilPlayerLeagueOfLegend.findMany({
    where,
    skip: (page -1)*limit,
    take:limit,
    include: {
      user: { select: { id: true, username: true } },
      team: { select: { id: true, name: true, tag: true } }
    }
  })

  return profilPlayer

}