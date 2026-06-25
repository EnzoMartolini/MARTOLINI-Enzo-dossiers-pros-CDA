import { Router } from 'express'
import { requireAuth } from '../middlewares/requireAuth.js'
import {
  createRoster,
  getRostersByTeamId,
  addPlayerToRoster,
  removePlayerFromRoster,
  updateRoster,
  deleteRoster,
} from '../controllers/roster.controller.js'

const router = Router({ mergeParams: true })

/**
 * @swagger
 * /api/teams/{id}/rosters:
 *   get:
 *     summary: Lister les rosters d'une équipe
 *     tags: [Rosters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'équipe
 *     responses:
 *       200:
 *         description: Liste des rosters
 */
router.get('/', getRostersByTeamId)

/**
 * @swagger
 * /api/teams/{id}/rosters:
 *   post:
 *     summary: Créer un roster
 *     tags: [Rosters]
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
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Roster créé
 *       401:
 *         description: Non authentifié
 */
router.post('/', createRoster)

/**
 * @swagger
 * /api/teams/{id}/rosters/{rosterId}:
 *   patch:
 *     summary: Modifier un roster
 *     tags: [Rosters]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: rosterId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Roster mis à jour
 */
router.patch('/:rosterId', updateRoster)

/**
 * @swagger
 * /api/teams/{id}/rosters/{rosterId}:
 *   delete:
 *     summary: Supprimer un roster
 *     tags: [Rosters]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: rosterId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Roster supprimé
 */
router.delete('/:rosterId', deleteRoster)

/**
 * @swagger
 * /api/teams/{id}/rosters/{rosterId}/addMember:
 *   post:
 *     summary: Ajouter un joueur au roster
 *     tags: [Rosters]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: rosterId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [profilId]
 *             properties:
 *               profilId:
 *                 type: integer
 *                 description: ID du profil joueur LoL
 *               isCaptain:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       201:
 *         description: Joueur ajouté au roster
 *       403:
 *         description: Ce joueur n'est pas membre de votre équipe
 */
router.post('/:rosterId/addMember', requireAuth, addPlayerToRoster)

/**
 * @swagger
 * /api/teams/{id}/rosters/{rosterId}/members/{profilId}:
 *   delete:
 *     summary: Retirer un joueur du roster
 *     tags: [Rosters]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: rosterId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: profilId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Joueur retiré du roster
 */
router.delete('/:rosterId/members/:profilId', requireAuth, removePlayerFromRoster)

export default router