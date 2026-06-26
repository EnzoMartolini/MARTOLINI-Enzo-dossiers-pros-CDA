import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    team: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    profilPlayerLeagueOfLegend: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}))

import { prisma } from '../../prisma/prisma.js'
import {
  createTeamService,
  kickMemberService,
  transferOwnerService,
} from '../services/team.service.js'

beforeEach(() => vi.clearAllMocks())

describe('createTeamService', () => {
  it('crée une équipe avec des données valides', async () => {
    const fullTeam = { id: 1, name: 'Team Alpha', tag: 'ALPH', game: 'LEAGUE_OF_LEGENDS', created_at: new Date().toISOString(), user: { id: 1, username: 'owner' }, profilplayerleagueoflegend: [], teamjoinrequest: [] }
    prisma.team.findFirst.mockResolvedValue(null)
    prisma.team.findUnique.mockResolvedValueOnce(null)       // check already-owner
    prisma.team.create.mockResolvedValue({ id: 1, name: 'Team Alpha', tag: 'ALPH', game: 'LEAGUE_OF_LEGENDS' })
    prisma.profilPlayerLeagueOfLegend.updateMany.mockResolvedValue({ count: 0 })
    prisma.team.findUnique.mockResolvedValueOnce(fullTeam)   // getTeamByIdService

    const result = await createTeamService({ name: 'Team Alpha', tag: 'alph', userId: 1 })

    expect(result.name).toBe('Team Alpha')
    expect(prisma.team.create).toHaveBeenCalledOnce()
  })

  it('refuse si le nom ou tag est déjà pris', async () => {
    prisma.team.findFirst.mockResolvedValue({ id: 2, name: 'Team Alpha' })

    await expect(
      createTeamService({ name: 'Team Alpha', tag: 'NEW', userId: 1 })
    ).rejects.toMatchObject({ status: 409 })
  })

  it('refuse si l\'user est déjà owner d\'une équipe (RG-014)', async () => {
    prisma.team.findFirst.mockResolvedValue(null)
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })

    await expect(
      createTeamService({ name: 'Nouvelle Team', tag: 'NEW', userId: 1 })
    ).rejects.toMatchObject({ status: 409 })
  })
})

describe('kickMemberService', () => {
  it('refuse si l\'user n\'est pas owner (RG-050)', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })

    await expect(
      kickMemberService({ teamId: 1, targetUsername: 'player2', ownerId: 1 })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse si l\'owner essaie de se kicker lui-même (RG-051)', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue({ id: 1, username: 'owner', profilplayerleagueoflegend: { team_id: 1 } })

    await expect(
      kickMemberService({ teamId: 1, targetUsername: 'owner', ownerId: 1 })
    ).rejects.toMatchObject({ status: 400 })
  })
})

describe('transferOwnerService', () => {
  it('refuse si l\'user n\'est pas owner', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })

    await expect(
      transferOwnerService({ teamId: 1, newOwnerUsername: 'player2', currentOwnerId: 1 })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse si le nouveau owner n\'est pas membre de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue({
      id: 2, username: 'player2',
      profilplayerleagueoflegend: { team_id: 99 },
    })

    await expect(
      transferOwnerService({ teamId: 1, newOwnerUsername: 'player2', currentOwnerId: 1 })
    ).rejects.toMatchObject({ status: 400 })
  })
})