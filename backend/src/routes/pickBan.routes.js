import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { getPicksBansByGame, addBans, addPicks } from '../controllers/pickBan.controller.js'

const pickBanRoutes = Router({ mergeParams: true })

pickBanRoutes.get('/', getPicksBansByGame)
pickBanRoutes.post('/rosters/:rosterId/bans', auth, addBans)
pickBanRoutes.post('/rosters/:rosterId/picks', auth, addPicks)

export default pickBanRoutes
