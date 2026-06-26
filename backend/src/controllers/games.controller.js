import {
  getGameByIdService,
  submitGameResultService,
  deleteGameService,
} from '../services/games.service.js'

export const getGameById = async (req, res) => {
  try {
    const game = await getGameByIdService(parseInt(req.params.id))
    res.status(200).json(game)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const submitGameResult = async (req, res) => {
  try {
    const { winnerRosterId } = req.body ?? {}
    if (!winnerRosterId) return res.status(400).json({ message: 'winnerRosterId requis' })
    const game = await submitGameResultService({
      gameId: parseInt(req.params.id),
      winnerRosterId: parseInt(winnerRosterId),
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(200).json(game)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteGame = async (req, res) => {
  try {
    await deleteGameService({ gameId: parseInt(req.params.id) })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
