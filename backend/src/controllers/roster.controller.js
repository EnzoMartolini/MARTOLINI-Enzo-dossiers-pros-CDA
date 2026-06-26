import {
  createRosterService,
  getRostersByTeamIdService,
  addPlayerToRosterService,
  removePlayerFromRosterService,
  updateRosterService,
  deleteRosterService,
} from '../services/roster.service.js'

export const createRoster = async (req, res) => {
  try {
    const { name } = req.body ?? {}
    if (!name) return res.status(400).json({ message: 'name requis' })
    const roster = await createRosterService({
      teamId: parseInt(req.params.id),
      name,
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(201).json(roster)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getRostersByTeamId = async (req, res) => {
  try {
    const rosters = await getRostersByTeamIdService(parseInt(req.params.id))
    res.status(200).json(rosters)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateRoster = async (req, res) => {
  try {
    const roster = await updateRosterService({
      rosterId: parseInt(req.params.rosterId),
      data: req.body,
    })
    res.status(200).json(roster)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteRoster = async (req, res) => {
  try {
    await deleteRosterService({ rosterId: parseInt(req.params.rosterId) })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const addPlayerToRoster = async (req, res) => {
  try {
    const { profilId, isCaptain } = req.body ?? {}
    if (!profilId) return res.status(400).json({ message: 'profilId requis' })
    const composition = await addPlayerToRosterService({
      teamId: parseInt(req.params.id),
      rosterId: parseInt(req.params.rosterId),
      profilId: parseInt(profilId),
      isCaptain: isCaptain ?? false,
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(201).json(composition)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const removePlayerFromRoster = async (req, res) => {
  try {
    await removePlayerFromRosterService({
      teamId: parseInt(req.params.id),
      rosterId: parseInt(req.params.rosterId),
      profilId: parseInt(req.params.profilId),
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
