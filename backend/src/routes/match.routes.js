import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  getMatchById,
  getMatchesByTournamentId,
  createMatch,
  updateMatchResult,
  deleteMatch,
  generateNextRound,
  saveDraft,
  submitGameResult,
} from '../controllers/match.controller.js'

const matchRoutes = Router()

/**
 * @swagger
 * /api/matches/{id}:
 *   get:
 *     summary: Obtenir un match par ID
 *     tags: [Matches]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail du match
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 round:
 *                   type: integer
 *                 status:
 *                   type: string
 *                   enum: [PENDING, ONGOING, FINISHED]
 *                 team1:
 *                   $ref: '#/components/schemas/Team'
 *                 team2:
 *                   $ref: '#/components/schemas/Team'
 *                 winner:
 *                   $ref: '#/components/schemas/Team'
 *       404:
 *         description: Match introuvable
 */
matchRoutes.get('/:id', getMatchById)

/**
 * @swagger
 * /api/matches/{id}/games:
 *   post:
 *     summary: Soumettre le résultat d'une partie
 *     tags: [Matches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du match
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [winnerId]
 *             properties:
 *               winnerId:
 *                 type: integer
 *                 description: ID de l'équipe gagnante
 *     responses:
 *       201:
 *         description: Résultat enregistré
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé
 */
matchRoutes.post('/:id/draft', requireAuth, saveDraft)
matchRoutes.post('/:id/games', submitGameResult)

export default matchRoutes