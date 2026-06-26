import { Router } from 'express'
import { prisma } from '../../prisma/prisma.js'

const devRoutes = Router()

// Retourne tous les IDs utiles pour les tests Postman
devRoutes.get('/context', async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true, username: true, role: true,
      profilplayerleagueoflegend: {
        select: {
          id: true, role: true,
          team: { select: { id: true, name: true, tag: true } },
          compositionleagueoflegendroster: {
            select: {
              is_captain: true,
              id_roster: true,
              roster: {
                select: {
                  id: true,
                  roster: { select: { id: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { id: 'asc' },
  })

  const rosters = await prisma.roster.findMany({
    select: {
      id: true,
      id_team: true,
      leagueoflegendroster: { select: { id: true, name: true } },
      team: { select: { name: true, tag: true, owner_id: true } },
    },
    orderBy: { id: 'asc' },
  })

  const tournaments = await prisma.tournament.findMany({
    select: { id: true, status: true, format: true, seriesFormat: true, max_teams: true, owner_id: true },
    orderBy: { id: 'asc' },
  })

  res.json({ users, rosters, tournaments })
})

export default devRoutes
