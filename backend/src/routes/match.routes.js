import { Router } from 'express'
import {
  getMatchById,
  getMatchesByTournamentId,
  createMatch,
  updateMatchResult,
  deleteMatch,
  generateNextRound,
  submitGameResult,
} from '../controllers/match.controller.js'

const matchRoutes = Router()

// Publiques
matchRoutes.get('/:id', getMatchById)

// Capitaine
matchRoutes.post('/:id/games', submitGameResult)

// Admin
matchRoutes.post('/', createMatch)
matchRoutes.patch('/:id/result', updateMatchResult)
matchRoutes.delete('/:id', deleteMatch)

export default matchRoutes