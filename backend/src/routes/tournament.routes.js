import { Router } from 'express'
import {
  createTournament,
  getTournaments,
  getMyTournaments,
  getTournamentById,
  updateTournament,
  deleteTournament,
  startTournament,
} from '../controllers/tournament.controller.js'
import { validate } from '../middlewares/validate.js'
import { createTournamentSchema } from '../schemas/tournament.schema.js'
import { requireAuth } from '../middlewares/requireAuth.js'
import { generateNextRound, getMatchesByTournamentId } from '../controllers/match.controller.js'

const tournamentRoutes = Router()

/**
 * @swagger
 * /api/tournaments:
 *   get:
 *     summary: Lister les tournois
 *     tags: [Tournaments]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UPCOMING, ONGOING, FINISHED, CANCELLED]
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [SINGLE_ELIMINATION, DOUBLE_ELIMINATION]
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
 *         description: Liste des tournois
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Tournament'
 */
tournamentRoutes.get('/', getTournaments)
tournamentRoutes.get('/mine', requireAuth, getMyTournaments)

/**
 * @swagger
 * /api/tournaments/{id}:
 *   get:
 *     summary: Obtenir un tournoi par ID
 *     tags: [Tournaments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail du tournoi avec bracket (depuis Redis si disponible)
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Tournament'
 *                 - type: object
 *                   properties:
 *                     bracket:
 *                       type: object
 *                       nullable: true
 *       404:
 *         description: Tournoi introuvable
 */
tournamentRoutes.get('/:id', getTournamentById)

/**
 * @swagger
 * /api/tournaments:
 *   post:
 *     summary: Créer un tournoi
 *     tags: [Tournaments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [format, seriesFormat, startDate, endTime]
 *             properties:
 *               format:
 *                 type: string
 *                 enum: [SINGLE_ELIMINATION, DOUBLE_ELIMINATION]
 *               seriesFormat:
 *                 type: string
 *                 enum: [BO1, BO3, BO5]
 *               maxTeams:
 *                 type: integer
 *                 enum: [4, 8, 16, 32]
 *                 default: 8
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endTime:
 *                 type: string
 *                 format: date-time
 *               cashprize:
 *                 type: number
 *               participationPrice:
 *                 type: number
 *     responses:
 *       201:
 *         description: Tournoi créé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Tournament'
 *       400:
 *         description: Données invalides — start_date dans le passé (RG-028), end_time <= start_date (RG-029), max_teams invalide
 *       401:
 *         description: Non authentifié
 */
tournamentRoutes.post('/', requireAuth, validate(createTournamentSchema), createTournament)

/**
 * @swagger
 * /api/tournaments/{id}:
 *   patch:
 *     summary: Modifier un tournoi
 *     tags: [Tournaments]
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
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endTime:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Tournoi mis à jour
 *       401:
 *         description: Non authentifié
 */
tournamentRoutes.patch('/:id', requireAuth, updateTournament)

/**
 * @swagger
 * /api/tournaments/{id}:
 *   delete:
 *     summary: Supprimer un tournoi
 *     tags: [Tournaments]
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
 *         description: Tournoi supprimé
 *       401:
 *         description: Non authentifié
 */
tournamentRoutes.delete('/:id', requireAuth, deleteTournament)

/**
 * @swagger
 * /api/tournaments/{id}/start:
 *   post:
 *     summary: Démarrer un tournoi
 *     tags: [Tournaments]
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
 *         description: Tournoi démarré — bracket généré
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Réservé à l'organisateur
 *       409:
 *         description: Moins de 4 équipes inscrites — tournoi annulé (RG-035)
 */
tournamentRoutes.post('/:id/start', requireAuth, startTournament)

export default tournamentRoutes