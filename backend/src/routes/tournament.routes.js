import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  createTournament,
  getTournaments,
  getTournamentById,
  registerRoster,
  startTournament,
} from '../controllers/tournament.controller.js'

const router = Router()

router.get('/', getTournaments)
router.get('/:id', getTournamentById)

router.post('/',  createTournament)
router.post('/:id/register',  registerRoster)
router.post('/:id/start',  startTournament)

export default router
