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

export const findProfilPlayerLeagueOfLegendService = async ({ userId, profilPlayerId }) => {
  if(!userId && !profilPlayerId ) throw new Error ('profilPlayerId ou userId requis');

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

export const listProfilPlayerLeagueOfLegendService = async ({ search, page = 1, limit = 20 }) => {

  console.log({search: search})
  const where = {}
  if (search?.role)  where.role = search.role.toUpperCase();
  if (search?.rank)  where.rank = { contains: search.rank, mode: 'insensitive' }
  if (search?.team_id)  where.team_id = parseInt(search.team_id)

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