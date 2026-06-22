import { API_URL } from './api.js'

const handleRes = (res) => {
  if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message ?? 'Erreur')))
  return res.json()
}

export const rostersService = {
  getByTeamId: (authFetch, teamId) =>
    authFetch(`${API_URL}/api/teams/${teamId}/rosters`).then(handleRes),
}
