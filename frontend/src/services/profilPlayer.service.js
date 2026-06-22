import { API_URL, apiFetch } from './api.js'

export const profilPlayerService = {
  getMe: (authFetch) =>
    authFetch(`${API_URL}/api/profilPlayerLeagueOfLegend/me`)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null),

  saveMe: (authFetch, { puuid, role, rank }) =>
    authFetch(`${API_URL}/api/profilPlayerLeagueOfLegend/me`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ puuid, role, rank }),
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.json()
    }),
}
