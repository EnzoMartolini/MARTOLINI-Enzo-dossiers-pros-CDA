import { Router } from 'express'
import {
  createTeam,
  getTeams,
  getTeamById,
  updateTeam,
  deleteTeam,
  kickMember,
  transferOwner,
} from '../controllers/team.controller.js'
import { validate } from '../middlewares/validate.js'
import { createTeamSchema, transferOwnerSchema } from '../schemas/team.schema.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const teamRoutes = Router()

teamRoutes.get('/', getTeams)
teamRoutes.get('/:id', getTeamById)

teamRoutes.post('/', requireAuth, validate(createTeamSchema), createTeam)
teamRoutes.patch('/:id', requireAuth, updateTeam)
teamRoutes.delete('/:id', requireAuth, deleteTeam)
teamRoutes.delete('/:id/members/:username', requireAuth, kickMember)
teamRoutes.patch('/:id/captain', requireAuth, validate(transferOwnerSchema), transferOwner)

export default teamRoutes
