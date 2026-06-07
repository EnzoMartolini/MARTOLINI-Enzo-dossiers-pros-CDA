import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  createRoster,
  getRostersByTeamId,
  addPlayerToRoster,
  removePlayerFromRoster,
  updateRoster,
  deleteRoster,
} from '../controllers/roster.controller.js'

const router = Router({ mergeParams: true })

router.get('/', getRostersByTeamId)
router.post('/',  createRoster)
router.patch('/:rosterId',  updateRoster)
router.delete('/:rosterId',  deleteRoster)
router.post('/:rosterId/addMember',  addPlayerToRoster)
router.delete('/:rosterId/members/:profilId',  removePlayerFromRoster)

export default router
