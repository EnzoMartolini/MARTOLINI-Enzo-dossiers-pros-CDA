import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

// Données des 4 équipes avec leurs rosters
const teamsData = [
  {
    name: 'T1', tag: 'T1', rosterName: 'T1 Main Roster',
    players: [
      { username: 'Zeus',     mail: 'zeus@t1.gg',      puuid: 'T1-PUUID-ZEUS-001', role: 'TOP',     rank: 'Challenger', isCaptain: true  },
      { username: 'Oner',     mail: 'oner@t1.gg',      puuid: 'T1-PUUID-ONER-002', role: 'JUNGLE',  rank: 'Challenger', isCaptain: false },
      { username: 'Faker',    mail: 'faker@t1.gg',     puuid: 'T1-PUUID-FAKE-003', role: 'MID',     rank: 'Challenger', isCaptain: false },
      { username: 'Gumayusi', mail: 'guma@t1.gg',      puuid: 'T1-PUUID-GUMA-004', role: 'ADC',     rank: 'Challenger', isCaptain: false },
      { username: 'Keria',    mail: 'keria@t1.gg',     puuid: 'T1-PUUID-KERI-005', role: 'SUPPORT', rank: 'Challenger', isCaptain: false },
    ],
  },
  {
    name: 'G2 Esports', tag: 'G2', rosterName: 'G2 Main Roster',
    players: [
      { username: 'BrokenBlade', mail: 'bb@g2.gg',    puuid: 'G2-PUUID-BB-001',   role: 'TOP',     rank: 'Challenger', isCaptain: true  },
      { username: 'Yike',        mail: 'yike@g2.gg',  puuid: 'G2-PUUID-YIKE-002', role: 'JUNGLE',  rank: 'Challenger', isCaptain: false },
      { username: 'Caps',        mail: 'caps@g2.gg',  puuid: 'G2-PUUID-CAPS-003', role: 'MID',     rank: 'Challenger', isCaptain: false },
      { username: 'HansSama',    mail: 'hans@g2.gg',  puuid: 'G2-PUUID-HANS-004', role: 'ADC',     rank: 'Challenger', isCaptain: false },
      { username: 'Mikyx',       mail: 'mikyx@g2.gg', puuid: 'G2-PUUID-MIKY-005', role: 'SUPPORT', rank: 'Challenger', isCaptain: false },
    ],
  },
  {
    name: 'Cloud9', tag: 'C9', rosterName: 'C9 Main Roster',
    players: [
      { username: 'Fearless',  mail: 'fearless@c9.gg', puuid: 'C9-PUUID-FEAR-001', role: 'TOP',     rank: 'Challenger', isCaptain: true  },
      { username: 'Blaber',    mail: 'blaber@c9.gg',   puuid: 'C9-PUUID-BLAB-002', role: 'JUNGLE',  rank: 'Challenger', isCaptain: false },
      { username: 'Jojopyun',  mail: 'jojo@c9.gg',    puuid: 'C9-PUUID-JOJO-003', role: 'MID',     rank: 'Challenger', isCaptain: false },
      { username: 'Berserker', mail: 'bers@c9.gg',    puuid: 'C9-PUUID-BERS-004', role: 'ADC',     rank: 'Challenger', isCaptain: false },
      { username: 'Isles',     mail: 'isles@c9.gg',   puuid: 'C9-PUUID-ISLE-005', role: 'SUPPORT', rank: 'Challenger', isCaptain: false },
    ],
  },
  {
    name: 'Team Liquid', tag: 'TL', rosterName: 'TL Main Roster',
    players: [
      { username: 'Bwipo',   mail: 'bwipo@tl.gg',  puuid: 'TL-PUUID-BWIP-001', role: 'TOP',     rank: 'Challenger', isCaptain: true  },
      { username: 'Pyosik',  mail: 'pyosik@tl.gg', puuid: 'TL-PUUID-PYOS-002', role: 'JUNGLE',  rank: 'Challenger', isCaptain: false },
      { username: 'APA',     mail: 'apa@tl.gg',    puuid: 'TL-PUUID-APA-003',  role: 'MID',     rank: 'Challenger', isCaptain: false },
      { username: 'Yeon',    mail: 'yeon@tl.gg',   puuid: 'TL-PUUID-YEON-004', role: 'ADC',     rank: 'Challenger', isCaptain: false },
      { username: 'CoreJJ',  mail: 'core@tl.gg',   puuid: 'TL-PUUID-CORE-005', role: 'SUPPORT', rank: 'Challenger', isCaptain: false },
    ],
  },
]

async function main() {
  console.log('🌱 Début du seed...\n')

  // Nettoyage dans l'ordre des dépendances
  await prisma.compositionLeagueOfLegendRoster.deleteMany()
  await prisma.leagueOfLegendRoster.deleteMany()
  await prisma.roster.deleteMany()
  await prisma.profilPlayerLeagueOfLegend.deleteMany()
  await prisma.team.deleteMany()
  await prisma.user.deleteMany()
  console.log('🧹 Base nettoyée\n')

  const hashedPassword = await bcrypt.hash('password123', 10)

  // Création de l'admin — utilisé pour créer et lancer les tournois
  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      mail: 'admin@riftarena.gg',
      password: hashedPassword,
      role: 'ADMIN',
    },
  })
  console.log(`👑 Admin créé — id: ${admin.id}\n`)

  // Création des équipes
  for (const teamData of teamsData) {

    // 1. Création des users
    const users = []
    for (const player of teamData.players) {
      const user = await prisma.user.create({
        data: {
          username: player.username,
          mail: player.mail,
          password: hashedPassword,
          role: 'PLAYER',
        },
      })
      users.push({ user, player })
    }

    // 2. Création de la team — le capitaine en est l'owner
    const captain = users.find((u) => u.player.isCaptain)
    const team = await prisma.team.create({
      data: {
        name: teamData.name,
        tag: teamData.tag,
        game: 'LEAGUE_OF_LEGENDS',
        owner_id: captain.user.id,
      },
    })

    // 3. Création des profils joueurs liés à la team
    const profils = []
    for (const { user, player } of users) {
      const profil = await prisma.profilPlayerLeagueOfLegend.create({
        data: {
          puuid: player.puuid,
          role: player.role,
          rank: player.rank,
          id_user: user.id,
          team_id: team.id,
        },
      })
      profils.push({ profil, player })
    }

    // 4. Création du roster et du roster LoL
    const roster = await prisma.roster.create({
      data: { id_team: team.id },
    })

    const lolRoster = await prisma.leagueOfLegendRoster.create({
      data: {
        name: teamData.rosterName,
        roster_id: roster.id,
      },
    })

    // 5. Ajout des joueurs à la composition du roster
    for (const { profil, player } of profils) {
      await prisma.compositionLeagueOfLegendRoster.create({
        data: {
          id_profil_player: profil.id,
          id_roster: lolRoster.id,
          is_captain: player.isCaptain,
        },
      })
    }

    console.log(`✅ ${teamData.name} — team id: ${team.id} | roster id: ${roster.id} | owner id: ${captain.user.id}`)
  }

  console.log('\n✅ Seed terminé')
  console.log('📋 Mot de passe de tous les comptes : password123')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => await prisma.$disconnect())