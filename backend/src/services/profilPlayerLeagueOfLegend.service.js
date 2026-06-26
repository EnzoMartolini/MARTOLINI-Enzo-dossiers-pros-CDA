import { prisma } from "../../prisma/prisma.js";

const getPuuidService = async (riotId) =>  {

  const [splitedGameName, tagLine] = riotId.split('#')
  const url = `https://europe.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${splitedGameName}/${tagLine}`
  const response = await fetch(url, {
    headers: { 'X-Riot-Token': process.env.RIOT_API_KEY }
  })

  const data = await response.json()
  return data.puuid
}

const getRankByPuuidService = async (puuid) => {
    const url = `https://euw1.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`
    const response = await fetch(url, {
      headers: { 'X-Riot-Token': process.env.RIOT_API_KEY }
    })

    const data = await response.json()
    if (!data.length) return 'UNRANKED'
    const rank = `${data[0].tier} ${data[0].rank}`
    return rank
}

export const createProfilPlayerLeagueOfLegendService = async ({ userId, gameName, role }) => {
  if (!userId || !gameName || !role ) throw Object.assign(new Error('userId, gameName et role requis'), { status: 400 })
  
  const puuid = await getPuuidService(gameName) 
  const rank = await getRankByPuuidService(puuid) 

  const existing = await prisma.profilPlayerLeagueOfLegend.findFirst({ where: { id_user: userId } })
  if (existing) throw Object.assign(new Error('Profil de joueur déjà existant'), { status: 409 })

  const profilPlayer = await prisma.profilPlayerLeagueOfLegend.create({
    data: {id_user: userId, puuid, role, rank}
  });

  return profilPlayer;
};

export const getProfilPlayerLeagueOfLegendServiceById = async ({ profilPlayerId }) => {
  if (!profilPlayerId) throw Object.assign(new Error('profilPlayerId requis'), { status: 400 })

  const profilPlayer = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id: profilPlayerId } })
  if (!profilPlayer) throw Object.assign(new Error('Profil introuvable'), { status: 404 })

  return profilPlayer
}

export const updateProfilPlayerLeagueOfLegendService = async ({ profilPlayerId, data }) => {
  if (!profilPlayerId) throw Object.assign(new Error('profilPlayerId requis'), { status: 400 })
  if (!data?.puuid && !data?.role && !data?.rank) throw Object.assign(new Error('Aucune donnée à modifier'), { status: 400 })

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

export const deleteProfilPlayerLeagueOfLegendService = async ({ profilPlayerId }) => {
  if (!profilPlayerId) throw Object.assign(new Error('profilPlayerId requis'), { status: 400 })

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