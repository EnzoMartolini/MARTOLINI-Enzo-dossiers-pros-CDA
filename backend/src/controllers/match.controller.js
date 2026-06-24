import {
  getMatchByIdService,
  getMatchesByTournamentIdService,
  createMatchService,
  updateMatchResultService,
  deleteMatchService,
  generateNextRoundService,
  saveDraftService,
} from '../services/match.service.js'

export const getMatchById = async (req, res) => {
  try {
    const match = await getMatchByIdService(parseInt(req.params.id))
    res.status(200).json(match)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getMatchesByTournamentId = async (req, res) => {
  try {
    const matches = await getMatchesByTournamentIdService(parseInt(req.params.id))
    res.status(200).json(matches)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const createMatch = async (req, res) => {
  try {
    const { tournamentId, firstRosterId, secondRosterId } = req.body ?? {}
    if (!tournamentId || !firstRosterId || !secondRosterId) {
      return res.status(400).json({ message: 'tournamentId, firstRosterId et secondRosterId requis' })
    }
    const match = await createMatchService({
      tournamentId: parseInt(tournamentId),
      firstRosterId: parseInt(firstRosterId),
      secondRosterId: parseInt(secondRosterId),
    })
    res.status(201).json(match)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateMatchResult = async (req, res) => {
  try {
    const { winnerRosterId } = req.body ?? {}
    if (!winnerRosterId) return res.status(400).json({ message: 'winnerRosterId requis' })
    const match = await updateMatchResultService({
      matchId: parseInt(req.params.id),
      winnerRosterId: parseInt(winnerRosterId),
    })
    res.status(200).json(match)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteMatch = async (req, res) => {
  try {
    await deleteMatchService({ matchId: parseInt(req.params.id) })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const generateNextRound = async (req, res) => {
  try {
    const bracket = await generateNextRoundService({
      tournamentId: parseInt(req.params.id),
    })
    res.status(200).json(bracket)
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
    res.status(201).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const submitGameResult = async (req, res) => {
  try {
    const { winnerRosterId } = req.body ?? {}
    if (!winnerRosterId) return res.status(400).json({ message: 'winnerRosterId requis' })
    const result = await updateMatchResultService({
      matchId: parseInt(req.params.id),
      winnerRosterId: parseInt(winnerRosterId),
    })
    res.status(201).json(result)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

