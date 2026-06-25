import { prisma } from '../../prisma/prisma.js'

// ── Bans ──────────────────────────────────────────────────────────────────────

export const addBansService = async ({ gameId, rosterId, bans }) => {
  const game = await prisma.gameLeagueOfLegend.findUnique({
    where: { game_id: gameId },
    include: { ban: true },
  })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })

  const bannedIds = game.ban.map((b) => b.champion_id)
  const duplicates = bans.filter((b) => bannedIds.includes(b.championId))
  if (duplicates.length) {
    throw Object.assign(new Error('Un ou plusieurs champions sont déjà bannis'), { status: 409 })
  }

  return prisma.ban.createMany({
    data: bans.map(({ championId, order }) => ({
      game_id: gameId,
      roster_id: rosterId,
      champion_id: championId,
      order,
    })),
  })
}

// ── Picks ─────────────────────────────────────────────────────────────────────

export const addPicksService = async ({ gameId, rosterId, picks }) => {
  const game = await prisma.gameLeagueOfLegend.findUnique({
    where: { game_id: gameId },
    include: { pick: true, ban: true },
  })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })

  const takenIds = [
    ...game.pick.map((p) => p.champion_id),
    ...game.ban.map((b) => b.champion_id),
  ]
  const duplicates = picks.filter((p) => takenIds.includes(p.championId))
  if (duplicates.length) {
    throw Object.assign(new Error('Un ou plusieurs champions sont déjà pris ou bannis'), { status: 409 })
  }

  return prisma.pick.createMany({
    data: picks.map(({ championId, order }) => ({
      game_id: gameId,
      roster_id: rosterId,
      champion_id: championId,
      order,
    })),
  })
}

// ── Lecture ───────────────────────────────────────────────────────────────────

export const getPicksBansByGameService = async ({ gameId }) => {
  const game = await prisma.gameLeagueOfLegend.findUnique({
    where: { game_id: gameId },
    include: {
      pick: { include: { champion: true, roster: true }, orderBy: { order: 'asc' } },
      ban:  { include: { champion: true, roster: true }, orderBy: { order: 'asc' } },
    },
  })
  if (!game) throw Object.assign(new Error('Game introuvable'), { status: 404 })
  return game
}
