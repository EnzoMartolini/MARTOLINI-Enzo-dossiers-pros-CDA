import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../prisma/prisma.js', () => ({
  prisma: {
    team: {
      findUnique: vi.fn(),
      findFirst:  vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    profilPlayerLeagueOfLegend: {
      findUnique: vi.fn(),
      update:     vi.fn(),
    },
    teamJoinRequest: {
      findFirst:  vi.fn(),
      findUnique: vi.fn(),
      findMany:   vi.fn(),
      create:     vi.fn(),
      update:     vi.fn(),
      delete:     vi.fn(),
    },
  },
}))

import { prisma } from '../../prisma/prisma.js'
import {
  joinRequestService,
  invitePlayerService,
  handleRequestService,
  getNotificationsService,
  cancelRequestService,
} from '../services/request.service.js'

beforeEach(() => vi.clearAllMocks())

const fakeTeam   = { id: 1, owner_id: 2 }
const fakeProfil = { id: 1, id_user: 1, team_id: null }

// ── joinRequestService ────────────────────────────────────────────────────────

describe('joinRequestService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(joinRequestService({ teamId: 99, userId: 1 })).rejects.toMatchObject({ status: 404 })
  })

  it('409 — l\'user est le capitaine de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    await expect(joinRequestService({ teamId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })

  it('403 — pas de profil joueur', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(null)
    await expect(joinRequestService({ teamId: 1, userId: 1 })).rejects.toMatchObject({ status: 403 })
  })

  it('409 — déjà membre de cette équipe', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue({ ...fakeProfil, team_id: 1 })
    await expect(joinRequestService({ teamId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })

  it('409 — demande déjà en attente', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(fakeProfil)
    prisma.teamJoinRequest.findFirst.mockResolvedValue({ id: 1, status: 'PENDING' })
    await expect(joinRequestService({ teamId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })

  it('crée la demande avec des données valides', async () => {
    prisma.team.findUnique.mockResolvedValue(fakeTeam)
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(fakeProfil)
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 10, id_user: 1, id_team: 1, sent_by: 'PLAYER' })

    const result = await joinRequestService({ teamId: 1, userId: 1 })

    expect(result.sent_by).toBe('PLAYER')
    expect(prisma.teamJoinRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sent_by: 'PLAYER' }) })
    )
  })
})

// ── invitePlayerService ───────────────────────────────────────────────────────

describe('invitePlayerService', () => {
  it('404 — équipe introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue(null)
    await expect(invitePlayerService({ teamId: 99, targetUsername: 'player', ownerId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('403 — non owner de l\'équipe', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 2 })
    await expect(invitePlayerService({ teamId: 1, targetUsername: 'player', ownerId: 1 }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('404 — joueur cible introuvable', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue(null)
    await expect(invitePlayerService({ teamId: 1, targetUsername: 'ghost', ownerId: 1 }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — invitation déjà en attente', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue({ id: 2, username: 'player' })
    prisma.teamJoinRequest.findFirst.mockResolvedValue({ id: 1 })
    await expect(invitePlayerService({ teamId: 1, targetUsername: 'player', ownerId: 1 }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('crée l\'invitation avec des données valides', async () => {
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.user.findUnique.mockResolvedValue({ id: 2, username: 'player' })
    prisma.teamJoinRequest.findFirst.mockResolvedValue(null)
    prisma.teamJoinRequest.create.mockResolvedValue({ id: 10, id_user: 2, id_team: 1, sent_by: 'TEAM' })

    const result = await invitePlayerService({ teamId: 1, targetUsername: 'player', ownerId: 1 })

    expect(result.sent_by).toBe('TEAM')
  })
})

// ── handleRequestService ──────────────────────────────────────────────────────

describe('handleRequestService', () => {
  it('404 — demande introuvable', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue(null)
    await expect(handleRequestService({ requestId: 99, userId: 1, status: 'ACCEPTED' }))
      .rejects.toMatchObject({ status: 404 })
  })

  it('409 — demande déjà traitée', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'ACCEPTED', sent_by: 'PLAYER', id_team: 1, id_user: 2 })
    await expect(handleRequestService({ requestId: 1, userId: 2, status: 'ACCEPTED' }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('403 — demande PLAYER répondue par un non-owner', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_team: 1, id_user: 2 })
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 99 })
    await expect(handleRequestService({ requestId: 1, userId: 1, status: 'ACCEPTED' }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('403 — invitation TEAM répondue par un autre joueur', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'TEAM', id_team: 1, id_user: 2 })
    await expect(handleRequestService({ requestId: 1, userId: 99, status: 'ACCEPTED' }))
      .rejects.toMatchObject({ status: 403 })
  })

  it('ACCEPTED — met à jour la demande et lie le joueur à l\'équipe', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_team: 1, id_user: 2 })
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.teamJoinRequest.update.mockResolvedValue({ id: 1, status: 'ACCEPTED' })
    prisma.profilPlayerLeagueOfLegend.update.mockResolvedValue({})

    await handleRequestService({ requestId: 1, userId: 1, status: 'ACCEPTED' })

    expect(prisma.teamJoinRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'ACCEPTED' } })
    )
    expect(prisma.profilPlayerLeagueOfLegend.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { team_id: 1 } })
    )
  })

  it('REFUSED — met à jour uniquement la demande (sans lier à l\'équipe)', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_team: 1, id_user: 2 })
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.teamJoinRequest.update.mockResolvedValue({ id: 1, status: 'REFUSED' })

    await handleRequestService({ requestId: 1, userId: 1, status: 'REFUSED' })

    expect(prisma.teamJoinRequest.update).toHaveBeenCalled()
    expect(prisma.profilPlayerLeagueOfLegend.update).not.toHaveBeenCalled()
  })
})

// ── getNotificationsService ───────────────────────────────────────────────────

describe('getNotificationsService', () => {
  it('retourne les invitations et demandes si l\'user est owner', async () => {
    prisma.teamJoinRequest.findMany
      .mockResolvedValueOnce([{ id: 1, created_at: new Date(), team: { id: 1, name: 'Alpha', tag: 'A' } }])
      .mockResolvedValueOnce([{ id: 2, created_at: new Date(), user: { id: 5, username: 'joueur' } }])
    prisma.team.findFirst.mockResolvedValue({ id: 1, name: 'Alpha', tag: 'A' })

    const result = await getNotificationsService({ userId: 1 })

    expect(result.invitations).toHaveLength(1)
    expect(result.joinRequests).toHaveLength(1)
    expect(result.invitations[0].type).toBe('TEAM_INVITE')
    expect(result.joinRequests[0].type).toBe('JOIN_REQUEST')
  })

  it('retourne des joinRequests vides si l\'user n\'est pas owner', async () => {
    prisma.teamJoinRequest.findMany.mockResolvedValueOnce([])
    prisma.team.findFirst.mockResolvedValue(null)

    const result = await getNotificationsService({ userId: 99 })

    expect(result.invitations).toHaveLength(0)
    expect(result.joinRequests).toHaveLength(0)
  })
})

// ── cancelRequestService ──────────────────────────────────────────────────────

describe('cancelRequestService', () => {
  it('404 — demande introuvable', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue(null)
    await expect(cancelRequestService({ requestId: 99, userId: 1 })).rejects.toMatchObject({ status: 404 })
  })

  it('409 — demande déjà traitée', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'ACCEPTED', sent_by: 'PLAYER', id_user: 1 })
    await expect(cancelRequestService({ requestId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 })
  })

  it('403 — joueur tente d\'annuler la demande d\'un autre', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_user: 2, id_team: 1 })
    await expect(cancelRequestService({ requestId: 1, userId: 1 })).rejects.toMatchObject({ status: 403 })
  })

  it('403 — owner tente d\'annuler l\'invitation d\'une autre équipe', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'TEAM', id_user: 2, id_team: 5 })
    prisma.team.findUnique.mockResolvedValue({ id: 5, owner_id: 99 })
    await expect(cancelRequestService({ requestId: 1, userId: 1 })).rejects.toMatchObject({ status: 403 })
  })

  it('joueur annule sa propre demande', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'PLAYER', id_user: 1, id_team: 1 })
    prisma.teamJoinRequest.delete.mockResolvedValue({})

    await cancelRequestService({ requestId: 1, userId: 1 })

    expect(prisma.teamJoinRequest.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })

  it('owner annule son invitation', async () => {
    prisma.teamJoinRequest.findUnique.mockResolvedValue({ id: 1, status: 'PENDING', sent_by: 'TEAM', id_user: 2, id_team: 1 })
    prisma.team.findUnique.mockResolvedValue({ id: 1, owner_id: 1 })
    prisma.teamJoinRequest.delete.mockResolvedValue({})

    await cancelRequestService({ requestId: 1, userId: 1 })

    expect(prisma.teamJoinRequest.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })
})
