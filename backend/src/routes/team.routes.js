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

const teamRoutes = Router()

// Routes publiques
teamRoutes.get('/', getTeams)
teamRoutes.get('/:id', getTeamById)

// Routes protégées
teamRoutes.post('/', createTeam)
teamRoutes.patch('/:id', updateTeam)
teamRoutes.delete('/:id', deleteTeam)
teamRoutes.delete('/:id/members/:username', kickMember)
teamRoutes.patch('/:id/captain', transferOwner)

export default teamRoutes