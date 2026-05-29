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
    },
    teamJoinRequest: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}))

import { prisma } from '../../prisma/prisma.js'
import {
  createTeamService,
  joinRequestService,
  cancelRequestService,
  kickMemberService,
} from '../services/team.service.js'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('createTeamService', () => {
  it('crée une équipe avec des données valides', async () => {
    prisma.team.findFirst.mockResolvedValue(null)
    prisma.team.findUnique.mockResolvedValue(null)
    prisma.team.create.mockResolvedValue({ id: 1, name: 'Team Alpha', tag: 'ALPH', game: 'LEAGUE_OF_LEGENDS', user: { id: 1, username: 'owner' } })

    const result = await createTeamService({ name: 'Team Alpha', tag: 'alph', userId: 1 })

    expect(result.name).toBe('Team Alpha')
    expect(prisma.team.create).toHaveBeenCalledOnce()
  })

  it('refuse si le nom est déjà pris', async () => {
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

describe('joinRequestService', () => {
  it('refuse si le joueur n\'a pas de profil (RG-020)', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(null)

    await expect(
      joinRequestService({ teamId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse si le joueur est déjà membre de l\'équipe', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: 1 })

    await expect(
      joinRequestService({ teamId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 409 })
  })

  it('refuse si une demande PENDING existe déjà', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: null })
    prisma.teamJoinRequest.findFirst.mockResolvedValue({ id: 1, status: 'PENDING' })

    await expect(
      joinRequestService({ teamId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 409 })
  })

  it('crée une demande avec des données valides', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ id: 1, team_id: null })
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 1, id_user: 1, id_team: 1, sent_by: 'PLAYER' })

    const result = await joinRequestService({ teamId: 1, userId: 1 })

    expect(result.sent_by).toBe('PLAYER')
  })
})

describe('cancelRequestService', () => {
  it('refuse si la demande n\'appartient pas à l\'user', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, id_user: 2, status: 'PENDING' })

    await expect(
      cancelRequestService({ requestId: 1, userId: 1 })
    ).rejects.toMatchObject({ status: 403 })
  })

  it('refuse si la demande est déjà traitée', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, id_user: 1, status: 'ACCEPTED' })

    await expect(
      cancelRequestService({ requestId: 1, userId: 1 })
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
