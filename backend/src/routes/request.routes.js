import { Router } from 'express'
import {
  joinRequest,
  invitePlayer,
  handleRequest,
  cancelRequest,
} from '../controllers/request.controller.js'

const requestRoutes = Router()

/**
 * @swagger
 * /api/request/{id}/requests:
 *   post:
 *     summary: Envoyer une demande pour rejoindre une équipe
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'équipe
 *     responses:
 *       201:
 *         description: Demande envoyée
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Vous n'avez pas de profil joueur (RG-020)
 *       409:
 *         description: Demande déjà en attente ou déjà membre
 */
requestRoutes.post('/:id/requests', joinRequest)

/**
 * @swagger
 * /api/request/{id}/invites:
 *   post:
 *     summary: Inviter un joueur dans l'équipe
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'équipe
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username]
 *             properties:
 *               username:
 *                 type: string
 *     responses:
 *       201:
 *         description: Invitation envoyée
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Réservé au capitaine
 */
requestRoutes.post('/:id/invites', invitePlayer)

/**
 * @swagger
 * /api/request/{id}/requests/{requestId}:
 *   patch:
 *     summary: Accepter ou refuser une demande / invitation
 *     tags: [Requests]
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
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACCEPTED, REJECTED]
 *     responses:
 *       200:
 *         description: Demande traitée
 *       401:
 *         description: Non authentifié
 */
requestRoutes.patch('/:id/requests/:requestId', handleRequest)

/**
 * @swagger
 * /api/request/requests/{requestId}:
 *   delete:
 *     summary: Annuler une demande
 *     tags: [Requests]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Demande annulée
 *       401:
 *         description: Non authentifié
 */
requestRoutes.delete('/requests/:requestId', cancelRequest)

export default requestRoutes