import { Router } from 'express'
import { auth } from '../middlewares/auth.js'
import { createProfilPlayerLeagueOfLegend, getProfilPlayerLeagueOfLegendById, updateProfilPlayerLeagueOfLegend, deleteProfilPlayerLeagueOfLegend, getProfilPlayer } from '../controllers/profilPlayerLeagueOfLegend.controller.js'

const profilPlayerLeagueOfLegendRoutes = Router()

profilPlayerLeagueOfLegendRoutes.get('/', getProfilPlayer)
profilPlayerLeagueOfLegendRoutes.get('/:id', getProfilPlayerLeagueOfLegendById)
profilPlayerLeagueOfLegendRoutes.post('/', auth, createProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.patch('/:id', auth, updateProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.delete('/:id', auth, deleteProfilPlayerLeagueOfLegend)

export default profilPlayerLeagueOfLegendRoutes