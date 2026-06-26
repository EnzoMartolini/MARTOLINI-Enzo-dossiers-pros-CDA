import { API_URL } from './api.js'

const handleRes = (res) => {
  if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message ?? 'Erreur')))
  return res.json()
}

export const matchesService = {
  getById: (matchId) =>
    fetch(`${API_URL}/api/matches/${matchId}`).then(handleRes),

  submitResult: (authFetch, matchId, winnerRosterId) =>
    authFetch(`${API_URL}/api/matches/${matchId}/games`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winnerRosterId }),
    }).then(handleRes),

  saveDraft: (authFetch, matchId, { bluePicks, redPicks, blueBans, redBans }) =>
    authFetch(`${API_URL}/api/matches/${matchId}/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bluePicks, redPicks, blueBans, redBans }),
    }).then(handleRes),
}
