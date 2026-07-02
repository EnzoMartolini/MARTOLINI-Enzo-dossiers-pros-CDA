import {
  createTeamService,
  getMyTeamsService,
  getTeamsService,
  getTeamByIdService,
  updateTeamService,
  deleteTeamService,
  kickMemberService,
  transferOwnerService,
} from '../services/team.service.js'
import { getTeamMatchesService } from '../services/match.service.js'

export const createTeam = async (req, res) => {
  try {
    const { name, tag } = req.body
    if (!name || !tag) return res.status(400).json({ message: 'name et tag requis' })
    const team = await createTeamService({ name, tag, userId: req.user.id })
    res.status(201).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getMyTeams = async (req, res) => {
  try {
    const teams = await getMyTeamsService(req.user.id)
    res.status(200).json(teams)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTeams = async (req, res) => {
  try {
    const { search } = req.query
    const teams = await getTeamsService({ search })
    res.status(200).json(teams)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTeamById = async (req, res) => {
  try {
    const team = await getTeamByIdService(parseInt(req.params.id))
    res.status(200).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const updateTeam = async (req, res) => {
  try {
    const team = await updateTeamService({
      id: parseInt(req.params.id),
      data: req.body,
      userId: req.user.id,
      userRole: req.user.role,
    })
    res.status(200).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const deleteTeam = async (req, res) => {
  try {
    const team = await deleteTeamService({ id: parseInt(req.params.id), userId: req.user.id, userRole: req.user.role })
    res.status(200).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const kickMember = async (req, res) => {
  try {
    await kickMemberService({
      teamId: parseInt(req.params.id),
      targetUsername: req.params.username,
      ownerId: req.user.id,
      ownerRole: req.user.role,
    })
    res.status(204).send()
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const transferOwner = async (req, res) => {
  try {
    const { newCaptain } = req.body
    if (!newCaptain) return res.status(400).json({ message: 'newCaptain requis' })
    const team = await transferOwnerService({
      teamId: parseInt(req.params.id),
      newOwnerUsername: newCaptain,
      currentOwnerId: req.user.id,
      currentOwnerRole: req.user.role,
    })
    res.status(200).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getTeamMatches = async (req, res) => {
  try {
    const matches = await getTeamMatchesService(parseInt(req.params.id))
    res.json(matches)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}