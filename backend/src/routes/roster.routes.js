import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  createRoster,
  getRosters,
  addPlayerToRoster,
  removePlayerFromRoster,
} from '../controllers/roster.controller.js'

const router = Router({ mergeParams: true })

router.get('/', getRosters)
router.post('/',  createRoster)
router.post('/:rosterId/members',  addPlayerToRoster)
router.delete('/:rosterId/members/:profilId',  removePlayerFromRoster)

export default router
