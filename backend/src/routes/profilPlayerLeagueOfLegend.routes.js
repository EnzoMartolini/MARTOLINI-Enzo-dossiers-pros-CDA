import { Router } from 'express'
import {
  createProfilPlayerLeagueOfLegend,
  getProfilPlayerLeagueOfLegendById,
  updateProfilPlayerLeagueOfLegend,
  deleteProfilPlayerLeagueOfLegend,
  getProfilPlayer,
  getMyProfilPlayer,
  upsertMyProfilPlayer,
} from '../controllers/profilPlayerLeagueOfLegend.controller.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const profilPlayerLeagueOfLegendRoutes = Router()

// /me doit être enregistré AVANT /:id
profilPlayerLeagueOfLegendRoutes.get('/me', requireAuth, getMyProfilPlayer)
profilPlayerLeagueOfLegendRoutes.put('/me', requireAuth, upsertMyProfilPlayer)

/**
 * @swagger
 * /api/profilPlayerLeagueOfLegend:
 *   post:
 *     summary: Créer un profil joueur League of Legends
 *     tags: [Profil]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [puuid, role, rank]
 *             properties:
 *               puuid:
 *                 type: string
 *                 description: PUUID Riot Games du joueur
 *               role:
 *                 type: string
 *                 enum: [TOP, JUNGLE, MID, ADC, SUPPORT]
 *               rank:
 *                 type: string
 *                 example: GOLD II
 *     responses:
 *       201:
 *         description: Profil créé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfilPlayer'
 *       400:
 *         description: Champs manquants ou profil déjà existant
 */
profilPlayerLeagueOfLegendRoutes.post('/', createProfilPlayerLeagueOfLegend)

/**
 * @swagger
 * /api/profilPlayerLeagueOfLegend:
 *   get:
 *     summary: Lister les profils joueurs
 *     tags: [Profil]
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [TOP, JUNGLE, MID, ADC, SUPPORT]
 *       - in: query
 *         name: rank
 *         schema:
 *           type: string
 *       - in: query
 *         name: team_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Liste des profils
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ProfilPlayer'
 */
profilPlayerLeagueOfLegendRoutes.get('/', getProfilPlayer)

/**
 * @swagger
 * /api/profilPlayerLeagueOfLegend/{id}:
 *   get:
 *     summary: Obtenir un profil joueur par ID
 *     tags: [Profil]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Profil trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfilPlayer'
 *       400:
 *         description: Profil introuvable
 */
profilPlayerLeagueOfLegendRoutes.get('/:id', getProfilPlayerLeagueOfLegendById)

/**
 * @swagger
 * /api/profilPlayerLeagueOfLegend/{id}:
 *   patch:
 *     summary: Modifier un profil joueur
 *     tags: [Profil]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               puuid:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [TOP, JUNGLE, MID, ADC, SUPPORT]
 *               rank:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profil mis à jour
 *       400:
 *         description: Aucune donnée à modifier
 */
profilPlayerLeagueOfLegendRoutes.patch('/:id', updateProfilPlayerLeagueOfLegend)

/**
 * @swagger
 * /api/profilPlayerLeagueOfLegend/{id}:
 *   delete:
 *     summary: Supprimer un profil joueur
 *     tags: [Profil]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Profil supprimé
 */
profilPlayerLeagueOfLegendRoutes.delete('/:id', deleteProfilPlayerLeagueOfLegend)

export default profilPlayerLeagueOfLegendRoutes