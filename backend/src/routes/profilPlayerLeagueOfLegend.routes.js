import { Router } from 'express'
import { createProfilPlayerLeagueOfLegend, getProfilPlayerLeagueOfLegendById, updateProfilPlayerLeagueOfLegend, deleteProfilPlayerLeagueOfLegend, getProfilPlayer } from '../controllers/profilPlayerLeagueOfLegend.controller.js'

const profilPlayerLeagueOfLegendRoutes = Router()

profilPlayerLeagueOfLegendRoutes.post('/', createProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.get('/:id', getProfilPlayerLeagueOfLegendById)
profilPlayerLeagueOfLegendRoutes.get('/', getProfilPlayer)
profilPlayerLeagueOfLegendRoutes.patch('/:id', updateProfilPlayerLeagueOfLegend)
profilPlayerLeagueOfLegendRoutes.delete('/:id', deleteProfilPlayerLeagueOfLegend)

export default profilPlayerLeagueOfLegendRoutes