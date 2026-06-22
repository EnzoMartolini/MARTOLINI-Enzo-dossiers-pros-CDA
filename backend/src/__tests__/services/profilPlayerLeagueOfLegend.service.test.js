import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../../prisma/prisma.js', () => ({
  prisma: {
    profilPlayerLeagueOfLegend: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

import { prisma } from '../../../prisma/prisma.js'
import {
  createProfilPlayerLeagueOfLegendService,
  getProfilPlayerLeagueOfLegendServiceById,
  updateProfilPlayerLeagueOfLegendService,
  deleteProfilPlayerLeagueOfLegendService,
} from '../../services/profilPlayerLeagueOfLegend.service.js'

const fakeProfil = { id: 1, id_user: 1, puuid: 'test-puuid', role: 'TOP', rank: 'GOLD', team_id: null }

beforeEach(() => vi.clearAllMocks())

describe('createProfilPlayerLeagueOfLegendService', () => {
  it('crée un profil joueur', async () => {
    prisma.profilPlayerLeagueOfLegend.findFirst.mockResolvedValue(null)
    prisma.profilPlayerLeagueOfLegend.create.mockResolvedValue(fakeProfil)

    const result = await createProfilPlayerLeagueOfLegendService({
      userId: 1, puuid: 'test-puuid', role: 'TOP', rank: 'GOLD',
    })

    expect(result.puuid).toBe('test-puuid')
  })

  it('throw si champs manquants', async () => {
    await expect(
      createProfilPlayerLeagueOfLegendService({ userId: 1 })
    ).rejects.toThrow()
  })

  it('throw si profil déjà existant', async () => {
    prisma.profilPlayerLeagueOfLegend.findFirst.mockResolvedValue(fakeProfil)

    await expect(
      createProfilPlayerLeagueOfLegendService({ userId: 1, puuid: 'x', role: 'TOP', rank: 'GOLD' })
    ).rejects.toThrow()
  })
})

describe('getProfilPlayerLeagueOfLegendServiceById', () => {
  it('throw si profilPlayerId non fourni', async () => {
    await expect(getProfilPlayerLeagueOfLegendServiceById({})).rejects.toThrow()
  })

  it('retourne le profil par profilPlayerId', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(fakeProfil)

    const result = await getProfilPlayerLeagueOfLegendServiceById({ profilPlayerId: 1 })

    expect(result.id_user).toBe(1)
  })

  it('throw si profil introuvable', async () => {
    prisma.profilPlayerLeagueOfLegend.findUnique.mockResolvedValue(null)

    await expect(getProfilPlayerLeagueOfLegendServiceById({ profilPlayerId: 99 })).rejects.toThrow()
  })
})

describe('deleteProfilPlayerLeagueOfLegendService', () => {
  it('supprime le profil', async () => {
    prisma.profilPlayerLeagueOfLegend.delete.mockResolvedValue(fakeProfil)

    await deleteProfilPlayerLeagueOfLegendService({ profilPlayerId: 1 })

    expect(prisma.profilPlayerLeagueOfLegend.delete).toHaveBeenCalledWith({ where: { id: 1 } })
  })
})
