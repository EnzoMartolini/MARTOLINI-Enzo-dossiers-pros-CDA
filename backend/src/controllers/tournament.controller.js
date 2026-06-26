import {
  createTournamentService,
  getTournamentsService,
  getMyTournamentsService,
  getTournamentByIdService,
  updateTournamentService,
  deleteTournamentService,
  startTournamentService,
} from '../services/tournament.service.js'

export const createTournament = async (req, res) => {
  try {
    const { format, seriesFormat, maxTeams, startDate, endTime, cashprize, participationPrice } = req.body
    if (!format || !seriesFormat || !startDate || !endTime) {
      return res.status(400).json({ message: 'format, seriesFormat, startDate et endTime sont requis' })
    }
    const tournament = await createTournamentService({
      format, seriesFormat, maxTeams, startDate, endTime, cashprize, participationPrice,
      userId: req.user.id,
    })
    res.status(201).json(tournament)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getMyTournaments = async (req, res) => {
  try {
    const tournaments = await getMyTournamentsService({ userId: req.user.id })
    res.status(200).json(tournaments)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTournaments = async (req, res) => {
  try {
    const { status, format, seriesFormat, participationPrice, cashprize, maxTeams } = req.query
    const tournaments = await getTournamentsService({
      status,
      format,
      seriesFormat,
      participationPrice,
      cashprize,
      maxTeams: maxTeams ? parseInt(maxTeams) : undefined,
    })
    res.status(200).json(tournaments)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTournamentById = async (req, res) => {
  try {
    const tournament = await getTournamentByIdService(parseInt(req.params.id))
    res.status(200).json(tournament)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateTournament = async (req, res) => {
  try {
  const tournament = await updateTournamentService({
    id: parseInt(req.params.id),
    data: req.body,
    userId: req.user.id,
    userRole: req.user.role,
  })
    res.status(200).json(tournament)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteTournament = async (req, res) => {
  try {
    await deleteTournamentService({
      id: parseInt(req.params.id),
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const startTournament = async (req, res) => {
  try {
    const bracket = await startTournamentService({
      tournamentId: parseInt(req.params.id),
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(200).json(bracket)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}