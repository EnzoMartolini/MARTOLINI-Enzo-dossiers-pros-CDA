import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { requireAdmin } from '../middlewares/requireAuth.js'
import {
  getMatchById,
  createMatch,
  updateMatchResult,
  deleteMatch,
  saveDraft,
} from '../controllers/match.controller.js'

const matchRoutes = Router()

matchRoutes.get('/:id', getMatchById)

matchRoutes.post('/', auth, requireAdmin, createMatch)
matchRoutes.patch('/:id/result', auth, updateMatchResult)
matchRoutes.delete('/:id', auth, requireAdmin, deleteMatch)
matchRoutes.post('/:id/draft', auth, saveDraft)

export default matchRoutes
