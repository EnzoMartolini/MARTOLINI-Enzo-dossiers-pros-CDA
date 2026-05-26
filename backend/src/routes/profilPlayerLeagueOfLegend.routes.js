import { Router } from 'express'
import { createProfilPlayerLeagueOfLegend, findProfilPlayerLeagueOfLegend, updateProfilPlayerLeagueOfLegend, deleteProfilPlayerLeagueOfLegend } from '../controllers/profilPlayerLeagueOfLegend.controller.js'

const profilPlayerLeagueOfLegendRoutes = Router()

profilPlayerLeagueOfLegendRoutes.post('/', createProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.get('/', findProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.patch('/:id', updateProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.delete('/:id', deleteProfilPlayerLeagueOfLegend)

export default profilPlayerLeagueOfLegendRoutes