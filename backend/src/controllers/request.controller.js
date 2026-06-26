import {
    joinRequestService,
    invitePlayerService,
    handleRequestService,
    cancelRequestService,
    getNotificationsService,
  } from '../services/request.service.js'
  
  export const joinRequest = async (req, res) => {
    try {
      const request = await joinRequestService({
        teamId: parseInt(req.params.id),
        userId: req.user.id,
      })
      res.status(201).json(request)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const invitePlayer = async (req, res) => {
    try {
      const { targetUsername } = req.body ?? {}
      if (!targetUsername) return res.status(400).json({ message: 'targetUsername requis' })
      const request = await invitePlayerService({
        teamId: parseInt(req.params.id),
        targetUsername,
        ownerId: req.user.id,
        ownerRole: req.user.role,
      })
      res.status(201).json(request)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const handleRequest = async (req, res) => {
    try {
      const { status } = req.body ?? {}
      if (!['ACCEPTED', 'REFUSED'].includes(status)) {
        return res.status(400).json({ message: 'status doit être ACCEPTED ou REFUSED' })
      }
      const request = await handleRequestService({
        requestId: parseInt(req.params.requestId),
        userId: req.user.id,
        userRole: req.user.role,
        status,
      })
      res.status(200).json(request)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const getNotifications = async (req, res) => {
    try {
      const data = await getNotificationsService({ userId: req.user.id })
      res.json(data)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }

  export const cancelRequest = async (req, res) => {
    try {
      await cancelRequestService({
        requestId: parseInt(req.params.requestId),
        userId: req.user.id,
        userRole: req.user.role,
      })
      res.status(204).send()
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }