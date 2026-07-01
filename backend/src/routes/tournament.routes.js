import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { requireAdmin } from '../middlewares/requireAuth.js'
import {
  createTournament,
  getTournaments,
  getMyTournaments,
  getTournamentById,
  updateTournament,
  deleteTournament,
  startTournament,
} from '../controllers/tournament.controller.js'
import { generateNextRound, getMatchesByTournamentId } from '../controllers/match.controller.js'

const tournamentRoutes = Router()

tournamentRoutes.get('/', getTournaments)
tournamentRoutes.get('/mine', auth, getMyTournaments)
tournamentRoutes.get('/:id', getTournamentById)
tournamentRoutes.get('/:id/matches', getMatchesByTournamentId)
tournamentRoutes.post('/', auth, createTournament)
tournamentRoutes.patch('/:id', auth, updateTournament)
tournamentRoutes.delete('/:id', auth, deleteTournament)
tournamentRoutes.post('/:id/start', auth, startTournament)
tournamentRoutes.post('/:id/nextRound', auth, requireAdmin, generateNextRound)

export default tournamentRoutes
