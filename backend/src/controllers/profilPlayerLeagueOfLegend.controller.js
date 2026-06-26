import { createProfilPlayerLeagueOfLegendService, getProfilPlayerLeagueOfLegendService, getProfilPlayerLeagueOfLegendServiceById, updateProfilPlayerLeagueOfLegendService, deleteProfilPlayerLeagueOfLegendService, getMyProfilPlayerService, upsertMyProfilPlayerService } from '../services/profilPlayerLeagueOfLegend.service.js';

export const createProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const { gameName, role } = req.body ?? {}
    if (!gameName || !role ) return res.status(400).json({ message: 'gameName et role requis' })
    const profilPlayer = await createProfilPlayerLeagueOfLegendService({
      userId: req.user.id,
      gameName,
      role,
    })
    res.status(201).json(profilPlayer)
  } catch (error) {
    res.status(error.status ?? 500).json({ message: error.message })
  }
};

export const getProfilPlayerLeagueOfLegendById = async (req, res) => {
  try {
    const profilPlayer = await getProfilPlayerLeagueOfLegendServiceById({
      profilPlayerId: parseInt(req.params.id),
    })
    res.status(200).json(profilPlayer)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    const profilPlayer = await updateProfilPlayerLeagueOfLegendService({
      profilPlayerId: parseInt(req.params.id),
      data: req.body,
    })
    res.status(200).json(profilPlayer)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteProfilPlayerLeagueOfLegend = async (req, res) => {
  try {
    await deleteProfilPlayerLeagueOfLegendService({
      profilPlayerId: parseInt(req.params.id),
    })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getMyProfilPlayer = async (req, res) => {
  try {
    const profil = await getMyProfilPlayerService(req.user.id)
    res.json(profil ?? null)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export const upsertMyProfilPlayer = async (req, res) => {
  try {
    const { puuid, role, rank } = req.body
    const profil = await upsertMyProfilPlayerService({ userId: req.user.id, puuid, role, rank })
    res.json(profil)
  } catch (err) {
    res.status(err.status ?? 400).json({ message: err.message })
  }
}

export const getProfilPlayer = async (req, res) => {
  try {
    const { page, limit, ...search } = req.query
    const players = await getProfilPlayerLeagueOfLegendService({
      search,
      page:  parseInt(page)  || 1,
      limit: parseInt(limit) || 50,
    })
    res.status(200).json(players)
  } catch (error) {
    res.status(error.status ?? 500).json({ message: error.message })
  }
} 