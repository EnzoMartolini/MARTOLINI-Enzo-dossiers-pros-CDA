import { redis } from '../lib/redis.js'

const KEY = () => process.env.RIOT_API_KEY
const EUW  = 'https://euw1.api.riotgames.com'
const EU   = 'https://europe.api.riotgames.com'
const DDR  = 'https://ddragon.leagueoflegends.com/cdn/15.1.1'
const CACHE_TTL = 300 // 5 minutes

async function riotFetch(url) {
  const res = await fetch(url, { headers: { 'X-Riot-Token': KEY() } })
  if (res.status === 404) return null
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    console.error(`[Riot] ${res.status} — ${url}\n`, text)
    throw Object.assign(new Error(`Riot API ${res.status}`), { status: res.status, detail: text })
  }
  return res.json()
}

// Charge la liste des champions via Data Dragon et construit un Map { id → name }
let champMapCache = null
async function getChampMap() {
  if (champMapCache) return champMapCache
  const json = await fetch(`${DDR}/data/fr_FR/champion.json`).then((r) => r.json())
  champMapCache = new Map(
    Object.values(json.data).map((c) => [Number(c.key), { name: c.name, imageKey: c.id }])
  )
  return champMapCache
}

export async function getRiotPlayerByRiotId(gameName, tagLine) {
  if (!gameName || !tagLine) throw Object.assign(new Error('gameName et tagLine requis'), { status: 400 })
  if (!KEY()) throw Object.assign(new Error('RIOT_API_KEY non configurée'), { status: 500 })

  const cacheKey = `riot:search:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const account = await riotFetch(
    `${EU}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
  )
  if (!account) throw Object.assign(new Error('Compte Riot introuvable'), { status: 404 })

  const summoner = await riotFetch(`${EUW}/lol/summoner/v4/summoners/by-puuid/${account.puuid}`)
  if (!summoner) throw Object.assign(new Error('Invocateur introuvable'), { status: 404 })

  const leagues = await riotFetch(`${EUW}/lol/league/v4/entries/by-puuid/${account.puuid}`) ?? []
  const soloQ   = leagues.find((l) => l.queueType === 'RANKED_SOLO_5x5') ?? null

  const data = {
    puuid:         account.puuid,
    gameName:      account.gameName,
    tagLine:       account.tagLine,
    riotId:        `${account.gameName}#${account.tagLine}`,
    summonerLevel: summoner.summonerLevel,
    profileIconId: summoner.profileIconId,
    soloQ: soloQ ? {
      tier:   soloQ.tier,
      rank:   soloQ.rank,
      lp:     soloQ.leaguePoints,
      wins:   soloQ.wins,
      losses: soloQ.losses,
    } : null,
  }

  await redis.set(cacheKey, JSON.stringify(data), 'EX', CACHE_TTL)
  return data
}

export async function getRiotRankByPuuid(puuid) {
  if (!puuid) throw Object.assign(new Error('puuid requis'), { status: 400 })
  if (!KEY()) throw Object.assign(new Error('RIOT_API_KEY non configurée'), { status: 500 })

  const cacheKey = `riot:rank:${puuid}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const leagues = await riotFetch(`${EUW}/lol/league/v4/entries/by-puuid/${puuid}`) ?? []
  const soloQ   = leagues.find((l) => l.queueType === 'RANKED_SOLO_5x5') ?? null

  const data = {
    puuid,
    soloQ: soloQ ? {
      tier:   soloQ.tier,
      rank:   soloQ.rank,
      lp:     soloQ.leaguePoints,
      wins:   soloQ.wins,
      losses: soloQ.losses,
    } : null,
  }

  await redis.set(cacheKey, JSON.stringify(data), 'EX', CACHE_TTL)
  return data
}

export async function getRiotPlayerByPuuid(puuid) {
  if (!puuid) throw Object.assign(new Error('puuid requis'), { status: 400 })
  if (!KEY()) throw Object.assign(new Error('RIOT_API_KEY non configurée'), { status: 500 })

  const cacheKey = `riot:player:${puuid}`
  const cached = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  // 1 — Identité Riot (gameName + tagLine)
  const account = await riotFetch(`${EU}/riot/account/v1/accounts/by-puuid/${puuid}`)
  if (!account) throw Object.assign(new Error('Compte Riot introuvable'), { status: 404 })

  // 2 — Données invocateur (id, level, icône)
  const summoner = await riotFetch(`${EUW}/lol/summoner/v4/summoners/by-puuid/${puuid}`)
  if (!summoner) throw Object.assign(new Error('Invocateur introuvable'), { status: 404 })

  // 3 — Rang SoloQ
  const leagues = await riotFetch(`${EUW}/lol/league/v4/entries/by-puuid/${puuid}`) ?? []
  const soloQ   = leagues.find((l) => l.queueType === 'RANKED_SOLO_5x5') ?? null

  // 4 — Top 3 champions maîtrisés
  const masteries = await riotFetch(
    `${EUW}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}/top?count=3`
  ) ?? []

  const champMap = await getChampMap()
  const topChampions = masteries.map((m) => {
    const champ = champMap.get(m.championId)
    return {
      id:       m.championId,
      name:     champ?.name     ?? `Champion #${m.championId}`,
      imageKey: champ?.imageKey ?? String(m.championId),
      level:    m.championLevel,
      points:   m.championPoints,
    }
  })

  // 5 — 5 derniers matchs
  const matchIds = await riotFetch(
    `${EU}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=5&queue=420`
  ) ?? []

  const recentGames = []
  for (const id of matchIds) {
    const match = await riotFetch(`${EU}/lol/match/v5/matches/${id}`)
    if (!match) continue
    const participant = match.info.participants.find((p) => p.puuid === puuid)
    if (!participant) continue
    recentGames.push({
      matchId:      id,
      champion:     participant.championName,
      win:          participant.win,
      kills:        participant.kills,
      deaths:       participant.deaths,
      assists:      participant.assists,
      kda:          `${participant.kills}/${participant.deaths}/${participant.assists}`,
      date:         new Date(match.info.gameStartTimestamp).toISOString().split('T')[0],
      duration:     Math.floor(match.info.gameDuration / 60),
    })
  }

  const data = {
    puuid,
    riotId:        `${account.gameName}#${account.tagLine}`,
    gameName:      account.gameName,
    tagLine:       account.tagLine,
    summonerLevel: summoner.summonerLevel,
    profileIconId: summoner.profileIconId,
    soloQ: soloQ ? {
      tier:     soloQ.tier,
      rank:     soloQ.rank,
      lp:       soloQ.leaguePoints,
      wins:     soloQ.wins,
      losses:   soloQ.losses,
    } : null,
    topChampions,
    recentGames,
  }

  await redis.set(cacheKey, JSON.stringify(data), 'EX', CACHE_TTL)
  return data
}
