import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────────────────────────────

const mockPrismaTeam = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

const mockPrismaUser = {
  findUnique: jest.fn(),
}

const mockPrismaProfilPlayer = {
  update: jest.fn(),
  updateMany: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: {
    team: mockPrismaTeam,
    user: mockPrismaUser,
    profilPlayerLeagueOfLegend: mockPrismaProfilPlayer,
  },
}))

// ── Import après mocks ─────────────────────────────────────────────────────────

const {
  createTeamService,
  getTeamByIdService,
  updateTeamService,
  deleteTeamService,
  kickMemberService,
} = await import('../../services/team.service.js')

// ── Fixtures ───────────────────────────────────────────────────────────────────

const fakeTeam = {
  id: 1,
  name: 'Les Invocateurs',
  tag: 'LI',
  game: 'LEAGUE_OF_LEGENDS',
  owner_id: 2,
  created_at: new Date('2026-03-01T00:00:00Z'),
  user: { id: 2, username: 'kaelthas' },
  profilplayerleagueoflegend: [],
  teamjoinrequest: [],
}

const fakeUser = {
  id: 3,
  username: 'syndra',
  mail: 'syndra@riftarena.gg',
  role: 'PLAYER',
  profilplayerleagueoflegend: {
    id: 10,
    team_id: 1,
    role: 'MID',
    rank: 'DIAMOND',
  },
}

beforeEach(() => jest.clearAllMocks())

// ══════════════════════════════════════════════════════════════════════════════
// createTeamService
// ══════════════════════════════════════════════════════════════════════════════

describe('createTeamService', () => {
  it('crée l\'équipe et la retourne', async () => {
    mockPrismaTeam.findFirst.mockResolvedValue(null)
    mockPrismaTeam.findUnique
      .mockResolvedValueOnce(null)      // vérif already owner → pas owner
      .mockResolvedValue(fakeTeam)      // getTeamByIdService → retourne l'équipe
    mockPrismaTeam.create.mockResolvedValue(fakeTeam)
    mockPrismaProfilPlayer.updateMany.mockResolvedValue({ count: 1 })

    const result = await createTeamService({ name: 'Les Invocateurs', tag: 'li', userId: 2 })

    expect(mockPrismaTeam.create).toHaveBeenCalled()
    expect(result).toMatchObject({ id: 1, name: 'Les Invocateurs' })
  })

  it('throw 409 si le nom d\'équipe est déjà pris', async () => {
    mockPrismaTeam.findFirst.mockResolvedValue(fakeTeam) // conflit sur name

    const promise = createTeamService({ name: 'Les Invocateurs', tag: 'NEW', userId: 5 })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Ce nom d\'équipe est déjà pris' })
  })

  it('throw 409 si le tag est déjà pris', async () => {
    // Conflit sur tag : existing.name !== name mais existing.tag === tag
    const conflictOnTag = { ...fakeTeam, name: 'Autre Team' }
    mockPrismaTeam.findFirst.mockResolvedValue(conflictOnTag)

    const promise = createTeamService({ name: 'Nouvelle Team', tag: 'LI', userId: 5 })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Ce tag est déjà pris' })
  })

  it('throw 409 si l\'utilisateur est déjà owner d\'une équipe', async () => {
    mockPrismaTeam.findFirst.mockResolvedValue(null)
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // déjà owner

    const promise = createTeamService({ name: 'Nouvelle Team', tag: 'NT', userId: 2 })

    await expect(promise).rejects.toMatchObject({ status: 409, message: 'Vous êtes déjà owner d\'une équipe' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// getTeamByIdService
// ══════════════════════════════════════════════════════════════════════════════

describe('getTeamByIdService', () => {
  it('retourne l\'équipe formatée', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)

    const result = await getTeamByIdService(1)

    expect(result).toHaveProperty('id', 1)
    expect(result).toHaveProperty('name', 'Les Invocateurs')
    expect(result).toHaveProperty('owner')
    expect(mockPrismaTeam.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 1 } }))
  })

  it('throw 404 si l\'équipe est introuvable', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(null)

    await expect(getTeamByIdService(999)).rejects.toMatchObject({ status: 404, message: 'Équipe introuvable' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// updateTeamService
// ══════════════════════════════════════════════════════════════════════════════

describe('updateTeamService', () => {
  it('met à jour l\'équipe si l\'utilisateur est owner', async () => {
    const updated = { ...fakeTeam, name: 'Nouveau Nom' }
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.update.mockResolvedValue(updated)

    const result = await updateTeamService({
      id: 1,
      data: { name: 'Nouveau Nom' },
      userId: 2,
      userRole: 'PLAYER',
    })

    expect(result.name).toBe('Nouveau Nom')
    expect(mockPrismaTeam.update).toHaveBeenCalled()
  })

  it('met à jour l\'équipe si l\'utilisateur est ADMIN (bypass owner)', async () => {
    const updated = { ...fakeTeam, tag: 'ADM' }
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.update.mockResolvedValue(updated)

    const result = await updateTeamService({
      id: 1,
      data: { tag: 'ADM' },
      userId: 99, // pas owner
      userRole: 'ADMIN',
    })

    expect(result.tag).toBe('ADM')
  })

  it('throw 403 si l\'utilisateur n\'est pas owner', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // owner_id = 2

    const promise = updateTeamService({
      id: 1,
      data: { name: 'Hack' },
      userId: 5, // pas owner
      userRole: 'PLAYER',
    })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 400 si aucune donnée à modifier', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)

    const promise = updateTeamService({
      id: 1,
      data: {},
      userId: 2,
      userRole: 'PLAYER',
    })

    await expect(promise).rejects.toMatchObject({ status: 400, message: 'Aucune donnée à modifier' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// deleteTeamService
// ══════════════════════════════════════════════════════════════════════════════

describe('deleteTeamService', () => {
  it('supprime l\'équipe si l\'utilisateur est owner', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.delete.mockResolvedValue(fakeTeam)

    const result = await deleteTeamService({ id: 1, userId: 2, userRole: 'PLAYER' })

    expect(mockPrismaTeam.delete).toHaveBeenCalledWith({ where: { id: 1 } })
    expect(result).toEqual(fakeTeam)
  })

  it('supprime l\'équipe si l\'utilisateur est ADMIN (bypass owner)', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaTeam.delete.mockResolvedValue(fakeTeam)

    await deleteTeamService({ id: 1, userId: 99, userRole: 'ADMIN' })

    expect(mockPrismaTeam.delete).toHaveBeenCalled()
  })

  it('throw 403 si l\'utilisateur n\'est pas owner', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)

    const promise = deleteTeamService({ id: 1, userId: 5, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 404 si l\'équipe est introuvable', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(null)

    const promise = deleteTeamService({ id: 999, userId: 2, userRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 404, message: 'Équipe introuvable' })
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// kickMemberService
// ══════════════════════════════════════════════════════════════════════════════

describe('kickMemberService', () => {
  it('retire le joueur de l\'équipe (team_id mis à null)', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // owner_id = 2
    mockPrismaUser.findUnique.mockResolvedValue(fakeUser)
    mockPrismaProfilPlayer.update.mockResolvedValue({ ...fakeUser.profilplayerleagueoflegend, team_id: null })

    await kickMemberService({ teamId: 1, targetUsername: 'syndra', ownerId: 2, ownerRole: 'PLAYER' })

    expect(mockPrismaProfilPlayer.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 10 },
      data: { team_id: null },
    }))
  })

  it('throw 403 si l\'appelant n\'est pas owner', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam) // owner_id = 2

    const promise = kickMemberService({ teamId: 1, targetUsername: 'syndra', ownerId: 5, ownerRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 403, message: 'Accès interdit' })
  })

  it('throw 404 si le joueur ciblé est introuvable', async () => {
    mockPrismaTeam.findUnique.mockResolvedValue(fakeTeam)
    mockPrismaUser.findUnique.mockResolvedValue(null)

    const promise = kickMemberService({ teamId: 1, targetUsername: 'ghost', ownerId: 2, ownerRole: 'PLAYER' })

    await expect(promise).rejects.toMatchObject({ status: 404, message: 'Joueur introuvable' })
  })
})
