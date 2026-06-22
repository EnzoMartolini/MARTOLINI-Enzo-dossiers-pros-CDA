import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT']
const RANKS = ['Iron I', 'Bronze III', 'Silver II', 'Gold IV', 'Platinum II', 'Emerald I', 'Diamond IV']

async function main() {
  console.log('🌱 Seeding database...')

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

  // ── 15 joueurs ────────────────────────────────────────────────────────────────
  const users = []
  for (let i = 1; i <= 15; i++) {
    const u = await prisma.user.upsert({
      where:  { mail: `player${i}@test.com` },
      update: {},
      create: {
        username: `Player${String(i).padStart(2, '0')}`,
        mail:     `player${i}@test.com`,
        password: playerPassword,
      },
    })
    users.push(u)
  }

  // ── Profils LoL ───────────────────────────────────────────────────────────────
  for (let i = 0; i < users.length; i++) {
    const exists = await prisma.profilPlayerLeagueOfLegend.findUnique({
      where: { id_user: users[i].id },
    })
    if (!exists) {
      await prisma.profilPlayerLeagueOfLegend.create({
        data: {
          id_user: users[i].id,
          puuid:   `seed-puuid-${users[i].id}-${i}`,
          role:    ROLES[i % 5],
          rank:    RANKS[i % RANKS.length],
        },
      })
    }
  }

  // ── 3 équipes (5 membres chacune + roster complet) ───────────────────────────
  const teamsDef = [
    { name: 'Phoenix Rising', tag: 'PHX', indices: [0, 1, 2, 3, 4]   },
    { name: 'Storm Brigade',  tag: 'STR', indices: [5, 6, 7, 8, 9]   },
    { name: 'Iron Wolves',    tag: 'IWL', indices: [10, 11, 12, 13, 14] },
  ]

  for (const def of teamsDef) {
    const owner = users[def.indices[0]]

    // Créer l'équipe si elle n'existe pas
    let team = await prisma.team.findFirst({
      where: { OR: [{ name: def.name }, { tag: def.tag }] },
    })
    if (!team) {
      team = await prisma.team.create({
        data: { name: def.name, tag: def.tag, game: 'LEAGUE_OF_LEGENDS', owner_id: owner.id },
      })
    }

    // Rattacher les membres à l'équipe (seulement si pas déjà dans une équipe)
    for (const idx of def.indices) {
      await prisma.profilPlayerLeagueOfLegend.updateMany({
        where: { id_user: users[idx].id, team_id: null },
        data:  { team_id: team.id },
      })
    }

    // Créer un roster complet si non existant
    const rosterName = `${def.name} Main`
    const existingLol = await prisma.leagueOfLegendRoster.findUnique({ where: { name: rosterName } })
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
    }
  }

  // ── Tournoi de test ───────────────────────────────────────────────────────────
  const tournamentExists = await prisma.tournament.findFirst()
  if (!tournamentExists) {
    const start = new Date()
    start.setDate(start.getDate() + 7)
    const end = new Date(start)
    end.setHours(end.getHours() + 6)

    await prisma.tournament.create({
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

  console.log('\n✅ Seed terminé !')
  console.log('─────────────────────────────────────────')
  console.log('  Joueurs : player1@test.com → player15@test.com')
  console.log('  Mot de passe joueurs : Test1234!')
  console.log('  Admin : admin@riftarena.com / Admin1234!')
  console.log('  Équipes :')
  console.log('    • Phoenix Rising [PHX] — Player01→05')
  console.log('    • Storm Brigade  [STR] — Player06→10')
  console.log('    • Iron Wolves    [IWL] — Player11→15')
  console.log('─────────────────────────────────────────')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
