import { jest } from '@jest/globals'

const mockPrismaProfilPlayer = {
  findFirst: jest.fn(),
  findUnique: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}

jest.unstable_mockModule('../../../prisma/prisma.js', () => ({
  prisma: { profilPlayerLeagueOfLegend: mockPrismaProfilPlayer },
}))

const fakeProfil = {
  id: 1,
  id_user: 42,
  puuid: 'abc-123-puuid',
  role: 'MID',
  rank: 'GOLD II',
  team_id: null,
}

// Mock fetch globalement pour éviter les vrais appels Riot API
global.fetch = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  global.fetch
    .mockResolvedValueOnce({ json: async () => ({ puuid: 'abc-123-puuid' }) })
    .mockResolvedValueOnce({ json: async () => [{ queueType: 'RANKED_SOLO_5x5', tier: 'GOLD', rank: 'II' }] })
})

const {
  createProfilPlayerLeagueOfLegendService,
  getProfilPlayerLeagueOfLegendServiceById,
  updateProfilPlayerLeagueOfLegendService,
  deleteProfilPlayerLeagueOfLegendService,
} = await import('../../services/profilPlayerLeagueOfLegend.service.js')

// ════════════════════════════════════════════════════════
// createProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('createProfilPlayerLeagueOfLegendService', () => {
  it('crée un profil via riotId et le retourne', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(null)
    mockPrismaProfilPlayer.create.mockResolvedValue(fakeProfil)

    const result = await createProfilPlayerLeagueOfLegendService({
      userId: 42,
      gameName: 'Faker#KR1',
      role: 'MID',
    })

    expect(mockPrismaProfilPlayer.create).toHaveBeenCalled()
    expect(result).toEqual(fakeProfil)
  })

  it('throw 400 si champs manquants', async () => {
    await expect(
      createProfilPlayerLeagueOfLegendService({ userId: 42 })
    ).rejects.toMatchObject({ status: 400 })
  })

  it('throw 409 si profil déjà existant', async () => {
    mockPrismaProfilPlayer.findFirst.mockResolvedValue(fakeProfil)

    await expect(
      createProfilPlayerLeagueOfLegendService({ userId: 42, gameName: 'Faker#KR1', role: 'MID' })
    ).rejects.toMatchObject({ status: 409 })
  })
})

// ════════════════════════════════════════════════════════
// getProfilPlayerLeagueOfLegendServiceById
// ════════════════════════════════════════════════════════
describe('getProfilPlayerLeagueOfLegendServiceById', () => {
  it('retourne un profil par id', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(fakeProfil)

    const result = await getProfilPlayerLeagueOfLegendServiceById({ profilPlayerId: 1 })

    expect(result).toEqual(fakeProfil)
  })

  it('throw 404 si profil introuvable', async () => {
    mockPrismaProfilPlayer.findUnique.mockResolvedValue(null)

    await expect(
      getProfilPlayerLeagueOfLegendServiceById({ profilPlayerId: 999 })
    ).rejects.toMatchObject({ status: 404 })
  })
})

// ════════════════════════════════════════════════════════
// updateProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('updateProfilPlayerLeagueOfLegendService', () => {
  it('met à jour le rank', async () => {
    const updated = { ...fakeProfil, rank: 'PLATINUM I' }
    mockPrismaProfilPlayer.update.mockResolvedValue(updated)

    const result = await updateProfilPlayerLeagueOfLegendService({
      profilPlayerId: 1,
      data: { rank: 'PLATINUM I' },
    })

    expect(result.rank).toBe('PLATINUM I')
  })

  it('throw 400 si profilPlayerId manquant', async () => {
    await expect(
      updateProfilPlayerLeagueOfLegendService({ data: { rank: 'GOLD' } })
    ).rejects.toMatchObject({ status: 400 })
  })

  it('throw 400 si aucune donnée à modifier', async () => {
    await expect(
      updateProfilPlayerLeagueOfLegendService({ profilPlayerId: 1, data: {} })
    ).rejects.toMatchObject({ status: 400 })
  })
})

// ════════════════════════════════════════════════════════
// deleteProfilPlayerLeagueOfLegendService
// ════════════════════════════════════════════════════════
describe('deleteProfilPlayerLeagueOfLegendService', () => {
  it('supprime et retourne le profil', async () => {
    mockPrismaProfilPlayer.delete.mockResolvedValue(fakeProfil)

    const result = await deleteProfilPlayerLeagueOfLegendService({ profilPlayerId: 1 })

    expect(result).toEqual(fakeProfil)
  })

  it('throw 400 si profilPlayerId manquant', async () => {
    await expect(
      deleteProfilPlayerLeagueOfLegendService({})
    ).rejects.toMatchObject({ status: 400 })
  })
})
