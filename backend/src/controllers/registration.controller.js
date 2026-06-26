import {
    getRegistrationService,
    registerRosterService,
    updateRegistrationService,
    cancelRegistrationService,
  } from '../services/registration.service.js'
  
  export const getRegistration = async (req, res) => {
    try {
      const registration = await getRegistrationService({
        tournamentId: parseInt(req.params.id),
        userId: req.user.id,
      })
      res.status(200).json(registration)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const registerRoster = async (req, res) => {
    try {
      const { rosterId } = req.body ?? {}
      if (!rosterId) return res.status(400).json({ message: 'rosterId requis' })
      const registration = await registerRosterService({
        tournamentId: parseInt(req.params.id),
        rosterId: parseInt(rosterId),
        userId: req.user.id,
        userRole: req.user.role,
      })
      res.status(201).json(registration)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const updateRegistration = async (req, res) => {
    try {
      const { rosterId } = req.body ?? {}
      if (!rosterId) return res.status(400).json({ message: 'rosterId requis' })
      const registration = await updateRegistrationService({
        tournamentId: parseInt(req.params.id),
        rosterId: parseInt(rosterId),
        userId: req.user.id,
        userRole: req.user.role,
      })
      res.status(200).json(registration)
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }
  
  export const cancelRegistration = async (req, res) => {
    try {
      await cancelRegistrationService({
        tournamentId: parseInt(req.params.id),
        userId: req.user.id,
      })
      res.status(204).send()
    } catch (err) {
      res.status(err.status ?? 500).json({ message: err.message })
    }
  }