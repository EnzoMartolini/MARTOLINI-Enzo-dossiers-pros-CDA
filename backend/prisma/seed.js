import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const EU  = 'https://europe.api.riotgames.com'
const KEY = () => process.env.RIOT_API_KEY

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Résoudre un Riot ID → puuid via l'API Riot
// Retourne null si introuvable ou si la clé API n'est pas configurée
async function resolvePuuid(gameName, tagLine) {
  if (!KEY()) return null
  try {
    const url = `${EU}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
    const res = await fetch(url, { headers: { 'X-Riot-Token': KEY() } })
    if (!res.ok) return null
    const data = await res.json()
    return data.puuid ?? null
  } catch {
    return null
  }
}

// 20 joueurs LEC 2024/2025 — 4 équipes de 5, rôles complets
// tagLine "EUW" est le choix le plus courant pour les pros EUW
// Si un compte est introuvable, le seed continue avec un puuid placeholder
const LEC_PLAYERS = [
  // Phoenix Rising — G2 Esports 2024
  { username: 'BrokenBlade', gameName: 'BrokenBlade', tagLine: 'EUW', role: 'TOP' },
  { username: 'Yike',        gameName: 'Yike',         tagLine: 'EUW', role: 'JUNGLE' },
  { username: 'Caps',        gameName: 'Caps',          tagLine: 'EUW', role: 'MID' },
  { username: 'HansSama',    gameName: 'Hans Sama',     tagLine: 'EUW', role: 'ADC' },
  { username: 'Mikyx',       gameName: 'Mikyx',         tagLine: 'EUW', role: 'SUPPORT' },
  // Storm Brigade — Fnatic 2024
  { username: 'Oscarinin',   gameName: 'Oscarinin',     tagLine: 'EUW', role: 'TOP' },
  { username: 'Razork',      gameName: 'Razork',        tagLine: 'EUW', role: 'JUNGLE' },
  { username: 'Humanoid',    gameName: 'Humanoid',      tagLine: 'EUW', role: 'MID' },
  { username: 'Noah',        gameName: 'Noah',          tagLine: 'EUW', role: 'ADC' },
  { username: 'JunFnatic',   gameName: 'Jun',           tagLine: 'EUW', role: 'SUPPORT' },
  // Iron Wolves — SK Gaming 2024
  { username: 'Irrelevant',  gameName: 'Irrelevant',    tagLine: 'EUW', role: 'TOP' },
  { username: 'Gilius',      gameName: 'Gilius',        tagLine: 'EUW', role: 'JUNGLE' },
  { username: 'Sertuss',     gameName: 'Sertuss',       tagLine: 'EUW', role: 'MID' },
  { username: 'Exakick',     gameName: 'Exakick',       tagLine: 'EUW', role: 'ADC' },
  { username: 'Doss',        gameName: 'Doss',          tagLine: 'EUW', role: 'SUPPORT' },
  // Void Seekers — Team Vitality 2024
  { username: 'Photon',      gameName: 'Photon',        tagLine: 'EUW', role: 'TOP' },
  { username: 'Bo',          gameName: 'Bo',            tagLine: 'EUW', role: 'JUNGLE' },
  { username: 'Perkz',       gameName: 'Perkz',         tagLine: 'EUW', role: 'MID' },
  { username: 'Carzzy',      gameName: 'Carzzy',        tagLine: 'EUW', role: 'ADC' },
  { username: 'Labrov',      gameName: 'Labrov',        tagLine: 'EUW', role: 'SUPPORT' },
]

const RANKS = ['Iron I', 'Bronze III', 'Silver II', 'Gold IV', 'Platinum II', 'Emerald I', 'Diamond IV', 'Master I', 'Grandmaster I', 'Challenger I']

async function main() {
  console.log('🌱 Seeding database...')

  // TRUNCATE + RESTART IDENTITY réinitialise les séquences → IDs toujours prévisibles
  await prisma.$executeRaw`TRUNCATE TABLE "User", "Team", "Roster", "LeagueOfLegendRoster", "CompositionLeagueOfLegendRoster", "ProfilPlayerLeagueOfLegend" RESTART IDENTITY CASCADE`
  console.log('🧹 Base nettoyée\n')

  const playerPassword = await bcrypt.hash('Test1234!', 10)
  const adminPassword  = await bcrypt.hash('Admin1234!', 10)

  // ── Admin ─────────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where:  { mail: 'admin@riftarena.com' },
    update: {},
    create: {
      username: 'AdminRift',
      mail: 'admin@riftarena.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  // ── 20 joueurs LEC + résolution Riot ID ──────────────────────────────────────
  console.log('\n🎮 Résolution des Riot IDs via l\'API Riot...')
  const users = []

  for (let i = 0; i < LEC_PLAYERS.length; i++) {
    const p = LEC_PLAYERS[i]
    const mail = `${p.username.toLowerCase()}@lec.com`

    // Chercher par username d'abord, puis par email, pour éviter les conflits
    let u = await prisma.user.findFirst({ where: { username: p.username } })
    if (!u) {
      u = await prisma.user.upsert({
        where:  { mail },
        update: {},
        create: { username: p.username, mail, password: playerPassword },
      })
    }
    users.push({ ...u, lecData: p })

    // Résoudre le puuid (1 appel par joueur, délai pour respecter le rate limit dev)
    let puuid = await resolvePuuid(p.gameName, p.tagLine)
    if (puuid) {
      console.log(`  ✅ ${p.gameName}#${p.tagLine} → puuid résolu`)
    } else {
      puuid = `placeholder-puuid-${u.id}-${i}`
      console.log(`  ⚠️  ${p.gameName}#${p.tagLine} → introuvable, puuid placeholder utilisé`)
    }

    // Upsert du profil LoL
    const existingPuuid = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { puuid } })
    if (!existingPuuid) {
      const existingUser = await prisma.profilPlayerLeagueOfLegend.findUnique({ where: { id_user: u.id } })
      if (existingUser) {
        await prisma.profilPlayerLeagueOfLegend.update({
          where: { id_user: u.id },
          data:  { puuid, role: p.role, rank: RANKS[i % RANKS.length] },
        })
      } else {
        await prisma.profilPlayerLeagueOfLegend.create({
          data: { id_user: u.id, puuid, role: p.role, rank: RANKS[i % RANKS.length] },
        })
      }
    }

    // Pause entre les appels API (clé dev : 20 req/s max)
    if (i < LEC_PLAYERS.length - 1) await sleep(100)
  }

  // ── 4 équipes (5 membres chacune + roster complet) ───────────────────────────
  const teamsDef = [
    { name: 'Phoenix Rising', tag: 'PHX', indices: [0,  1,  2,  3,  4]  },
    { name: 'Storm Brigade',  tag: 'STR', indices: [5,  6,  7,  8,  9]  },
    { name: 'Iron Wolves',    tag: 'IWL', indices: [10, 11, 12, 13, 14] },
    { name: 'Void Seekers',   tag: 'VDS', indices: [15, 16, 17, 18, 19] },
  ]

  const createdRosters = []

  for (const def of teamsDef) {
    const owner = users[def.indices[0]]

    let team = await prisma.team.findFirst({
      where: { OR: [{ name: def.name }, { tag: def.tag }, { owner_id: owner.id }] },
    })
    if (!team) {
      team = await prisma.team.create({
        data: { name: def.name, tag: def.tag, game: 'LEAGUE_OF_LEGENDS', owner_id: owner.id },
      })
    }

    for (const idx of def.indices) {
      await prisma.profilPlayerLeagueOfLegend.updateMany({
        where: { id_user: users[idx].id, team_id: null },
        data:  { team_id: team.id },
      })
    }

    const rosterName = `${def.name} Main`
    let existingLol = await prisma.leagueOfLegendRoster.findUnique({ where: { name: rosterName }, include: { roster: true } })
    if (!existingLol) {
      const roster = await prisma.roster.create({
        data: {
          id_team: team.id,
          leagueoflegendroster: { create: { name: rosterName } },
        },
        include: { leagueoflegendroster: true },
      })

      const lolId = roster.leagueoflegendroster.id

      for (let m = 0; m < def.indices.length; m++) {
        const profil = await prisma.profilPlayerLeagueOfLegend.findUnique({
          where: { id_user: users[def.indices[m]].id },
        })
        if (!profil) continue

        const alreadyIn = await prisma.compositionLeagueOfLegendRoster.findUnique({
          where: { id_profil_player: profil.id },
        })
        if (!alreadyIn) {
          await prisma.compositionLeagueOfLegendRoster.create({
            data: { id_profil_player: profil.id, id_roster: lolId, is_captain: m === 0 },
          })
        }
      }

      createdRosters.push(roster)
    } else {
      createdRosters.push({ id: existingLol.roster.id })
    }
  }

  // ── Tournoi de test + inscriptions ───────────────────────────────────────────
  let tournament = await prisma.tournament.findFirst({ where: { owner_id: admin.id } })
  if (!tournament) {
    const start = new Date()
    start.setDate(start.getDate() + 7)
    const end = new Date(start)
    end.setHours(end.getHours() + 6)

    tournament = await prisma.tournament.create({
      data: {
        format:       'SINGLE_ELIMINATION',
        seriesFormat: 'BO1',
        max_teams:    8,
        start_date:   start,
        end_time:     end,
        cashprize:    500,
        owner_id:     admin.id,
      },
    })
  }

  for (const roster of createdRosters) {
    const alreadyRegistered = await prisma.tournamentRegistration.findFirst({
      where: { id_tournament: tournament.id, id_roster: roster.id },
    })
    if (!alreadyRegistered) {
      await prisma.tournamentRegistration.create({
        data: { id_tournament: tournament.id, id_roster: roster.id },
      })
    }
  }

  console.log('\n✅ Seed terminé !')
  console.log('─────────────────────────────────────────')
  console.log('  Comptes joueurs : <username>@lec.com / Test1234!')
  console.log('  Admin           : admin@riftarena.com / Admin1234!')
  console.log('  Équipes :')
  console.log('    • Phoenix Rising [PHX] — G2 2024 (BrokenBlade, Yike, Caps, HansSama, Mikyx)')
  console.log('    • Storm Brigade  [STR] — Fnatic 2024 (Oscarinin, Razork, Humanoid, Noah, Jun)')
  console.log('    • Iron Wolves    [IWL] — SK Gaming 2024 (Irrelevant, Gilius, Sertuss, Exakick, Doss)')
  console.log('    • Void Seekers   [VDS] — Vitality 2024 (Photon, Bo, Perkz, Carzzy, Labrov)')
  console.log('─────────────────────────────────────────')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
