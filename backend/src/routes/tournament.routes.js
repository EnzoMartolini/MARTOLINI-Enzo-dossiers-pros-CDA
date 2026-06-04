import { Router } from 'express'
import {
  createTournament,
  getTournaments,
  getTournamentById,
  updateTournament,
  deleteTournament,
  startTournament,
} from '../controllers/tournament.controller.js'
import { generateNextRound, getMatchesByTournamentId } from '../controllers/match.controller.js'

const tournamentRoutes = Router()

tournamentRoutes.get('/', getTournaments)
tournamentRoutes.get('/:id', getTournamentById)
tournamentRoutes.post('/', createTournament)
tournamentRoutes.patch('/:id', updateTournament)
tournamentRoutes.delete('/:id', deleteTournament)
tournamentRoutes.post('/:id/start', startTournament)
tournamentRoutes.get('/:id/matches', getMatchesByTournamentId)
tournamentRoutes.post('/:id/nextRound', generateNextRound)

export default tournamentRoutes