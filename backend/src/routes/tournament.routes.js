import { Router } from 'express'
import {
  createTournament,
  getTournaments,
  getTournamentById,
  updateTournament,
  deleteTournament,
  startTournament,
} from '../controllers/tournament.controller.js'

const tournamentRoutes = Router()

tournamentRoutes.get('/', getTournaments)
tournamentRoutes.get('/:id', getTournamentById)
tournamentRoutes.post('/', createTournament)
tournamentRoutes.patch('/:id', updateTournament)
tournamentRoutes.delete('/:id', deleteTournament)
tournamentRoutes.post('/:id/start', startTournament)

export default tournamentRoutes