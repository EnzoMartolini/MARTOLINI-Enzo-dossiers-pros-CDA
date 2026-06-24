import { getMatchByIdService, submitGameResultService, saveDraftService } from '../services/match.service.js'

export const getMatchById = async (req, res) => {
  try {
    const match = await getMatchByIdService(parseInt(req.params.id))
    res.status(200).json(match)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const saveDraft = async (req, res) => {
  try {
    const { bluePicks, redPicks, blueBans, redBans } = req.body ?? {}
    const result = await saveDraftService({
      matchId: parseInt(req.params.id),
      bluePicks, redPicks, blueBans, redBans,
    })
    res.status(200).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const submitGameResult = async (req, res) => {
  try {
    const { winnerRosterId } = req.body ?? {}
    if (!winnerRosterId) return res.status(400).json({ message: 'winnerRosterId requis' })
    const result = await submitGameResultService({
      matchId: parseInt(req.params.id),
      winnerRosterId: parseInt(winnerRosterId),
      userId: req.user.id,
    })
    res.status(200).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
