import { prisma } from '../../prisma/prisma.js'

export const getAdminStatsService = async () => {
  const [
    totalUsers,
    totalTeams,
    totalPlayers,
    tournamentsByStatus,
    recentUsers,
    recentTournaments,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.team.count(),
    prisma.profilPlayerLeagueOfLegend.count(),
    prisma.tournament.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.user.findMany({
      orderBy: { created_at: 'desc' },
      take: 5,
      select: { id: true, username: true, mail: true, role: true, created_at: true },
    }),
    prisma.tournament.findMany({
      orderBy: { id: 'desc' },
      take: 4,
      select: {
        id: true, status: true, format: true, seriesFormat: true,
        max_teams: true, cashprize: true, start_date: true,
        user: { select: { id: true, username: true } },
        _count: { select: { tournamentregistration: true } },
      },
    }),
  ])

  const tournamentCounts = { UPCOMING: 0, ONGOING: 0, FINISHED: 0, CANCELLED: 0 }
  for (const { status, _count } of tournamentsByStatus) {
    tournamentCounts[status] = _count.id
  }

  return {
    users:       { total: totalUsers },
    teams:       { total: totalTeams },
    players:     { total: totalPlayers },
    tournaments: { total: Object.values(tournamentCounts).reduce((a, b) => a + b, 0), ...tournamentCounts },
    recentUsers,
    recentTournaments,
  }
}
