import { Router } from 'express'
import {
  getRegistration,
  registerRoster,
  updateRegistration,
  cancelRegistration,
} from '../controllers/registration.controller.js'
import { requireAuth } from '../middlewares/requireAuth.js'

const registrationRoutes = Router({ mergeParams: true })

/**
 * @swagger
 * /api/tournaments/{id}/registration:
 *   get:
 *     summary: Voir les inscriptions d'un tournoi
 *     tags: [Registration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du tournoi
 *     responses:
 *       200:
 *         description: Liste des inscriptions
 *       401:
 *         description: Non authentifié
 */
registrationRoutes.get('/', requireAuth, getRegistration)

/**
 * @swagger
 * /api/tournaments/{id}/registration:
 *   post:
 *     summary: Inscrire un roster à un tournoi
 *     tags: [Registration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du tournoi
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rosterId]
 *             properties:
 *               rosterId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Roster inscrit
 *       400:
 *         description: rosterId manquant
 *       401:
 *         description: Non authentifié
 *       409:
 *         description: Tournoi non UPCOMING ou roster déjà inscrit
 */
registrationRoutes.post('/', requireAuth, registerRoster)

/**
 * @swagger
 * /api/tournaments/{id}/registration:
 *   patch:
 *     summary: Modifier l'inscription (changer de roster)
 *     tags: [Registration]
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
 *             required: [rosterId]
 *             properties:
 *               rosterId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Inscription mise à jour
 *       401:
 *         description: Non authentifié
 */
registrationRoutes.patch('/', requireAuth, updateRegistration)

/**
 * @swagger
 * /api/tournaments/{id}/registration:
 *   delete:
 *     summary: Annuler son inscription à un tournoi
 *     tags: [Registration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       204:
 *         description: Inscription annulée
 *       401:
 *         description: Non authentifié
 */
registrationRoutes.delete('/', requireAuth, cancelRegistration)

export default registrationRoutes