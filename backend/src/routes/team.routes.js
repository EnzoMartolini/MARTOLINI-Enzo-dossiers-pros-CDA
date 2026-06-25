import { Router } from 'express'
import {
  createTeam,
  getTeams,
  getTeamById,
  updateTeam,
  deleteTeam,
  kickMember,
  transferOwner,
  getTeamMatches,
} from '../controllers/team.controller.js'
import { validate } from '../middlewares/validate.js'
import { createTeamSchema, transferOwnerSchema } from '../schemas/team.schema.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const teamRoutes = Router()

/**
 * @swagger
 * /api/teams:
 *   get:
 *     summary: Lister les équipes
 *     tags: [Teams]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Recherche par nom ou tag
 *     responses:
 *       200:
 *         description: Liste des équipes
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Team'
 */
teamRoutes.get('/', getTeams)

/**
 * @swagger
 * /api/teams/{id}:
 *   get:
 *     summary: Obtenir une équipe par ID
 *     tags: [Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Détail de l'équipe
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Team'
 *       404:
 *         description: Équipe introuvable
 */
teamRoutes.get('/:id', getTeamById)

/**
 * @swagger
 * /api/teams:
 *   post:
 *     summary: Créer une équipe
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, tag]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 50
 *               tag:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 5
 *                 description: Tag de l'équipe (lettres et chiffres uniquement)
 *     responses:
 *       201:
 *         description: Équipe créée
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Team'
 *       401:
 *         description: Non authentifié
 *       409:
 *         description: Nom ou tag déjà pris, ou vous êtes déjà owner d'une équipe (RG-014)
 */
teamRoutes.post('/', requireAuth, validate(createTeamSchema), createTeam)

/**
 * @swagger
 * /api/teams/{id}:
 *   patch:
 *     summary: Modifier une équipe
 *     tags: [Teams]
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
 *               name:
 *                 type: string
 *               tag:
 *                 type: string
 *     responses:
 *       200:
 *         description: Équipe mise à jour
 *       401:
 *         description: Non authentifié
 */
teamRoutes.patch('/:id', requireAuth, updateTeam)

/**
 * @swagger
 * /api/teams/{id}:
 *   delete:
 *     summary: Supprimer une équipe
 *     tags: [Teams]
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
 *         description: Équipe supprimée
 *       401:
 *         description: Non authentifié
 */
teamRoutes.delete('/:id', requireAuth, deleteTeam)

/**
 * @swagger
 * /api/teams/{id}/members/{username}:
 *   delete:
 *     summary: Exclure un membre de l'équipe
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'équipe
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *         description: Username du joueur à exclure
 *     responses:
 *       204:
 *         description: Joueur exclu
 *       400:
 *         description: Impossible de s'auto-exclure (RG-051)
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Réservé au capitaine (RG-050)
 *       404:
 *         description: Équipe ou joueur introuvable
 */
teamRoutes.delete('/:id/members/:username', requireAuth, kickMember)

/**
 * @swagger
 * /api/teams/{id}/captain:
 *   patch:
 *     summary: Transférer la propriété de l'équipe
 *     tags: [Teams]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [newCaptain]
 *             properties:
 *               newCaptain:
 *                 type: string
 *                 description: Username du nouveau capitaine
 *     responses:
 *       200:
 *         description: Propriété transférée
 *       400:
 *         description: Le joueur n'est pas membre de l'équipe
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Réservé au capitaine actuel
 */
teamRoutes.patch('/:id/captain', requireAuth, validate(transferOwnerSchema), transferOwner)
teamRoutes.get('/:id/matches', getTeamMatches)

export default teamRoutes