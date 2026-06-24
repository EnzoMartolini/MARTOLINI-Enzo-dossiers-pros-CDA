import { Router } from 'express'
import { getRiotPlayer, getRiotRank, searchRiotPlayer } from '../controllers/riot.controller.js'

const riotRoutes = Router()

/**
 * @swagger
 * /api/riot/search:
 *   get:
 *     summary: Rechercher un compte Riot par Riot ID (Nom#TAG)
 *     tags: [Riot]
 *     parameters:
 *       - in: query
 *         name: riotId
 *         required: true
 *         schema:
 *           type: string
 *         description: Riot ID au format "Nom#TAG" (ex. ShadowX#EUW1)
 *     responses:
 *       200:
 *         description: Données du compte Riot (puuid, rang, level, icône)
 *       400:
 *         description: Format invalide
 *       404:
 *         description: Compte introuvable
 */
riotRoutes.get('/search', searchRiotPlayer)

/**
 * @swagger
 * /api/riot/player/{puuid}:
 *   get:
 *     summary: Récupérer les données Riot d'un joueur par PUUID
 *     tags: [Riot]
 *     parameters:
 *       - in: path
 *         name: puuid
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Données Riot du joueur (rang, champions, matchs récents)
 *       404:
 *         description: Compte Riot introuvable
 */
riotRoutes.get('/rank/:puuid', getRiotRank)
riotRoutes.get('/player/:puuid', getRiotPlayer)

export default riotRoutes
