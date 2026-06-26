import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import {
  createProfilPlayerLeagueOfLegend,
  getProfilPlayerLeagueOfLegendById,
  updateProfilPlayerLeagueOfLegend,
  deleteProfilPlayerLeagueOfLegend,
  getProfilPlayer,
  getMyProfilPlayer,
  upsertMyProfilPlayer,
} from '../controllers/profilPlayerLeagueOfLegend.controller.js'

const profilPlayerLeagueOfLegendRoutes = Router()

// /me doit être enregistré AVANT /:id
profilPlayerLeagueOfLegendRoutes.get('/me', auth, getMyProfilPlayer)
profilPlayerLeagueOfLegendRoutes.put('/me', auth, upsertMyProfilPlayer)

profilPlayerLeagueOfLegendRoutes.get('/', getProfilPlayer)
profilPlayerLeagueOfLegendRoutes.get('/:id', getProfilPlayerLeagueOfLegendById)
profilPlayerLeagueOfLegendRoutes.post('/', auth, createProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.patch('/:id', auth, updateProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.delete('/:id', auth, deleteProfilPlayerLeagueOfLegend)

export default profilPlayerLeagueOfLegendRoutes
