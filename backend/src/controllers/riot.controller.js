import { getRiotPlayerByPuuid, getRiotPlayerByRiotId, getRiotRankByPuuid } from '../services/riot.service.js'

export const getRiotPlayer = async (req, res) => {
  try {
    const data = await getRiotPlayerByPuuid(req.params.puuid)
    res.json(data)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const getRiotRank = async (req, res) => {
  try {
    const data = await getRiotRankByPuuid(req.params.puuid)
    res.json(data)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}

export const searchRiotPlayer = async (req, res) => {
  try {
    const { riotId } = req.query
    if (!riotId || !riotId.includes('#')) {
      return res.status(400).json({ message: 'riotId doit être au format Nom#TAG' })
    }
    const [gameName, ...tagParts] = riotId.split('#')
    const tagLine = tagParts.join('#').trim()
    const cleanName = gameName.trim()
    const data = await getRiotPlayerByRiotId(cleanName, tagLine)
    res.json(data)
  } catch (err) {
    res.status(err.status ?? 500).json({ message: err.message })
  }
}
