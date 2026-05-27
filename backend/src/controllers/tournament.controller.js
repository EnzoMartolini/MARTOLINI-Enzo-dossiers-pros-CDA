import {
  createTournamentService,
  getTournamentsService,
  getTournamentByIdService,
  registerRosterService,
  startTournamentService,
} from '../services/tournament.service.js'

export const createTournament = async (req, res) => {
  try {
    const { format, seriesFormat, maxTeams, startDate, endTime, cashprize, participationPrice } = req.body
    if (!format || !seriesFormat || !startDate || !endTime) {
      return res.status(400).json({ message: 'format, seriesFormat, startDate et endTime sont requis' })
    }
    const tournament = await createTournamentService({
      format,
      seriesFormat,
      maxTeams,
      startDate,
      endTime,
      cashprize,
      participationPrice,
      userId: req.user.id,
    })
    res.status(201).json(tournament)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTournaments = async (req, res) => {
  try {
    const { status } = req.query
    const tournaments = await getTournamentsService({ status })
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

export const registerRoster = async (req, res) => {
  try {
    const { rosterId } = req.body ?? {}
    if (!rosterId) return res.status(400).json({ message: 'rosterId requis' })
    const registration = await registerRosterService({
      tournamentId: parseInt(req.params.id),
      rosterId: parseInt(rosterId),
      userId: req.user.id,
    })
    res.status(201).json(registration)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const startTournament = async (req, res) => {
  try {
    const bracket = await startTournamentService({
      tournamentId: parseInt(req.params.id),
      userId: req.user.id,
    })
    res.status(200).json(bracket)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
