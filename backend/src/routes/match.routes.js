import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import {
  getMatchById,
  getMatchesByTournamentId,
  createMatch,
  updateMatchResult,
  deleteMatch,
  generateNextRound,
} from '../controllers/match.controller.js'

const matchRoutes = Router()

matchRoutes.get('/:id', getMatchById)

matchRoutes.post('/', auth, createMatch)
matchRoutes.patch('/:id/result', auth, updateMatchResult)
matchRoutes.delete('/:id', auth, deleteMatch)

export default matchRoutes