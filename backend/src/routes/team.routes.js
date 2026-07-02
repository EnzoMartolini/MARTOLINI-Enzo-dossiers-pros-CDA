import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import {
  createTeam,
  getMyTeams,
  getTeams,
  getTeamById,
  updateTeam,
  deleteTeam,
  kickMember,
  transferOwner,
  getTeamMatches,
} from '../controllers/team.controller.js'

const teamRoutes = Router()

teamRoutes.get('/mine', auth, getMyTeams)
teamRoutes.get('/', getTeams)
teamRoutes.get('/:id', getTeamById)
teamRoutes.get('/:id/matches', getTeamMatches)

teamRoutes.post('/', auth, createTeam)
teamRoutes.patch('/:id', auth, updateTeam)
teamRoutes.delete('/:id', auth, deleteTeam)
teamRoutes.delete('/:id/members/:username', auth, kickMember)
teamRoutes.patch('/:id/captain', auth, transferOwner)

export default teamRoutes
