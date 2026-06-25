import {
  addBansService,
  addPicksService,
  getPicksBansByGameService,
} from '../services/pickBan.service.js'

export const getPicksBansByGame = async (req, res) => {
  try {
    const result = await getPicksBansByGameService({ gameId: parseInt(req.params.gameId) })
    res.status(200).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const addBans = async (req, res) => {
  try {
    const { bans } = req.body ?? {}
    if (!Array.isArray(bans) || !bans.length) {
      return res.status(400).json({ message: 'bans requis (tableau non vide)' })
    }

    const result = await addBansService({
      gameId: parseInt(req.params.gameId),
      rosterId: parseInt(req.params.rosterId),
      bans,
    })
    res.status(201).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const addPicks = async (req, res) => {
  try {
    const { picks } = req.body ?? {}
    if (!Array.isArray(picks) || !picks.length) {
      return res.status(400).json({ message: 'picks requis (tableau non vide)' })
    }

    const result = await addPicksService({
      gameId: parseInt(req.params.gameId),
      rosterId: parseInt(req.params.rosterId),
      picks,
    })
    res.status(201).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
