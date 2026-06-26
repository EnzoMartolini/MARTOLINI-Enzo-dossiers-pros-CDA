import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { requireAdmin } from '../middlewares/requireAuth.js'
import {
  getAdminStats,
  adminDeleteUser,
  adminUpdateUserRole,
  adminDeleteTeam,
  adminDeleteTournament,
  adminCancelTournament,
} from '../controllers/admin.controller.js'

const adminRoutes = Router()

adminRoutes.get('/stats',                    auth, requireAdmin, getAdminStats)
adminRoutes.delete('/users/:id',             auth, requireAdmin, adminDeleteUser)
adminRoutes.patch('/users/:id/role',         auth, requireAdmin, adminUpdateUserRole)
adminRoutes.delete('/teams/:id',             auth, requireAdmin, adminDeleteTeam)
adminRoutes.delete('/tournaments/:id',       auth, requireAdmin, adminDeleteTournament)
adminRoutes.patch('/tournaments/:id/cancel', auth, requireAdmin, adminCancelTournament)

export default adminRoutes
