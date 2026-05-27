import { jest } from '@jest/globals'

// ── Mocks ──────────────────────────────────────────────
const mockPrismaProfilPlayer = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { profilPlayerLeagueOfLegend: mockPrismaProfilPlayer },
}))

// ── Import après mocks ────────────────────────────────
let createProfilPlayerLeagueOfLegendService,
    findProfilPlayerLeagueOfLegendService,
    updateProfilPlayerLeagueOfLegendService,
    deleteProfilPlayerLeagueOfLegendService

const mod = await import('../../services/profilPlayerLeagueOfLegend.service.js')
createProfilPlayerLeagueOfLegendService = mod.createProfilPlayerLeagueOfLegendService
findProfilPlayerLeagueOfLegendService = mod.findProfilPlayerLeagueOfLegendService
updateProfilPlayerLeagueOfLegendService = mod.updateProfilPlayerLeagueOfLegendService
deleteProfilPlayerLeagueOfLegendService = mod.deleteProfilPlayerLeagueOfLegendService

// ── Helpers ────────────────────────────────────────────
const fakeProfil = {
  id: 1,
  id_user: 42,
  puuid: 'abc-123-puuid',
  role: 'MID',
  rank: 'GOLD',
  team_id: null,
  created_at: new Date(),
}

beforeEach(() => jest.clearAllMocks())

// ════════════════════════════════════════════════════════
// createProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('createProfilPlayerLeagueOfLegendService', () => {
  it('crée un profil et le retourne', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(null)
    mockPrismaProfilPlayer.create.mockResolvedValue(fakeProfil)

    const result = await createProfilPlayerLeagueOfLegendService({
      userId: 42,
      puuid: 'abc-123-puuid',
      role: 'MID',
      rank: 'GOLD',
    })

    expect(mockPrismaProfilPlayer.findFirst).toHaveBeenCalledWith({
      where: { id_user: 42 },
    })
    expect(mockPrismaProfilPlayer.create).toHaveBeenCalledWith({
      data: { id_user: 42, puuid: 'abc-123-puuid', role: 'MID', rank: 'GOLD' },
    })
    expect(result).toEqual(fakeProfil)
  })

  it('throw si champs manquants', async () => {
    await expect(createProfilPlayerLeagueOfLegendService({ userId: 42 }))
      .rejects.toThrow()
  })

  it('throw si profil déjà existant', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(fakeProfil)

    await expect(
      createProfilPlayerLeagueOfLegendService({
        userId: 42, puuid: 'abc', role: 'MID', rank: 'GOLD',
      })
    ).rejects.toThrow('Profil de joueur déjà existant')
  })
})

// ════════════════════════════════════════════════════════
// findProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('findProfilPlayerLeagueOfLegendService', () => {
  it('retourne un profil par profilPlayerId', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const result = await findProfilPlayerLeagueOfLegendService({ profilPlayerId: 1 })

    expect(mockPrismaProfilPlayer.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
    })
    expect(result).toEqual(fakeProfil)
  })

  it('retourne un profil par userId', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const result = await findProfilPlayerLeagueOfLegendService({ userId: 42 })

    expect(mockPrismaProfilPlayer.findUnique).toHaveBeenCalledWith({
      where: { id_user: 42 },
    })
    expect(result).toEqual(fakeProfil)
  })

  it('throw si aucun identifiant fourni', async () => {
    await expect(findProfilPlayerLeagueOfLegendService({}))
      .rejects.toThrow('profilPlayerId ou userId requis')
  })

  it('throw si profil introuvable', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(null)

    await expect(findProfilPlayerLeagueOfLegendService({ userId: 999 }))
      .rejects.toThrow()
  })
})

// ════════════════════════════════════════════════════════
// updateProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('updateProfilPlayerLeagueOfLegendService', () => {
  it('met à jour le rank', async () => {
    const updated = { ...fakeProfil, rank: 'PLATINUM' }
    mockPrismaProfilPlayer.update.mockResolvedValue(updated)

    const result = await updateProfilPlayerLeagueOfLegendService({
      profilPlayerId: 1,
      data: { rank: 'PLATINUM' },
    })

    expect(mockPrismaProfilPlayer.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { rank: 'PLATINUM' },
    })
    expect(result).toEqual(updated)
  })

  it('met à jour le role', async () => {
    const updated = { ...fakeProfil, role: 'ADC' }
    mockPrismaProfilPlayer.update.mockResolvedValue(updated)

    const result = await updateProfilPlayerLeagueOfLegendService({
      profilPlayerId: 1,
      data: { role: 'ADC' },
    })

    expect(mockPrismaProfilPlayer.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { role: 'ADC' },
    })
    expect(result).toEqual(updated)
  })

  it('throw si profilPlayerId manquant', async () => {
    await expect(updateProfilPlayerLeagueOfLegendService({ data: { rank: 'GOLD' } }))
      .rejects.toThrow('profilPlayerId requis')
  })

  it('throw si aucune donnée à modifier', async () => {
    await expect(updateProfilPlayerLeagueOfLegendService({ profilPlayerId: 1, data: {} }))
      .rejects.toThrow('Aucune donnée à modifier')
  })
})

// ════════════════════════════════════════════════════════
// deleteProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('deleteProfilPlayerLeagueOfLegendService', () => {
  it('supprime et retourne le profil', async () => {
    mockPrismaProfilPlayer.delete.mockResolvedValue(fakeProfil)

    const result = await deleteProfilPlayerLeagueOfLegendService({ profilPlayerId: 1 })

    expect(mockPrismaProfilPlayer.delete).toHaveBeenCalledWith({ where: { id: 1 } })
    expect(result).toEqual(fakeProfil)
  })

  it('throw si profilPlayerId manquant', async () => {
    await expect(deleteProfilPlayerLeagueOfLegendService({}))
      .rejects.toThrow('profilPlayerId requis')
  })
})