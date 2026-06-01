import {
  createTeamService,
  getTeamsService,
  getTeamByIdService,
  joinRequestService,
  invitePlayerService,
  handleRequestService,
  cancelRequestService,
  kickMemberService,
  transferOwnerService,
  updateTeamService,
  deleteTeamService
} from '../services/team.service.js'

export const createTeam = async (req, res) => {
  try {
    const { name, tag } = req.body
    if (!name || !tag) return res.status(400).json({ message: 'name et tag requis' })
    const team = await createTeamService({ name, tag, userId: req.body.userId })
    res.status(201).json(team)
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
     const user = await updateTeamService({
      id: parseInt(req.params.id),
      data: req.body
    });

    res.status(200).json(user);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteTeam = async (req, res) => {
  try {
    const team = await deleteTeamService ({id : parseInt(req.params.id)});
    res.status(200).json(team);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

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
    const { username } = req.body
    if (!username) return res.status(400).json({ message: 'username requis' })
    const request = await invitePlayerService({
      teamId: parseInt(req.params.id),
      targetUsername: username,
      ownerId: req.user.id,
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
      teamId: parseInt(req.params.id),
      ownerId: req.user.id,
      status,
    })
    res.status(200).json(request)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const cancelRequest = async (req, res) => {
  try {
    await cancelRequestService({
      requestId: parseInt(req.params.requestId),
      userId: req.user.id,
    })
    res.status(204).send()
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
    })
    res.status(200).json(team)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
