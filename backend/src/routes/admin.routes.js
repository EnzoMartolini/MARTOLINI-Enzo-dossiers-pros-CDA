import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  getAdminStats,
  adminDeleteUser,
  adminUpdateUserRole,
  adminDeleteTeam,
  adminDeleteTournament,
  adminCancelTournament,
} from '../controllers/admin.controller.js'

const adminRoutes = Router()

adminRoutes.get('/stats',                    requireAuth, getAdminStats)
adminRoutes.delete('/users/:id',             requireAuth, adminDeleteUser)
adminRoutes.patch('/users/:id/role',         requireAuth, adminUpdateUserRole)
adminRoutes.delete('/teams/:id',             requireAuth, adminDeleteTeam)
adminRoutes.delete('/tournaments/:id',       requireAuth, adminDeleteTournament)
adminRoutes.patch('/tournaments/:id/cancel', requireAuth, adminCancelTournament)

export default adminRoutes
