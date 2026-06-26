import { apiFetch } from './api.js'

export const playersService = {
  getAll: ({ role, rank, team_id, username, page = 1, limit = 50 } = {}) => {
    const params = new URLSearchParams()
    if (role) params.set('role', role)
    if (rank) params.set('rank', rank)
    if (team_id) params.set('team_id', team_id)
    if (username) params.set('username', username)
    params.set('page', page)
    params.set('limit', limit)
    return apiFetch(`/api/profilPlayerLeagueOfLegend?${params}`)
  },

  getById: (id) => apiFetch(`/api/profilPlayerLeagueOfLegend/${id}`),
}