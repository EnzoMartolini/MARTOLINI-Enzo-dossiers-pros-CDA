import { API_URL, apiFetch } from './api.js'

const handleRes = (res) => {
  if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message ?? 'Erreur')))
  if (res.status === 204) return null
  return res.json()
}

export const tournamentsService = {
  getAll: ({ status, format, page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (format) params.set('format', format)
    params.set('page', page)
    params.set('limit', limit)
    return apiFetch(`/api/tournaments?${params}`)
  },

  getById: (id) => apiFetch(`/api/tournaments/${id}`),

  create: (authFetch, data) =>
    authFetch(`${API_URL}/api/tournaments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleRes),

  update: (authFetch, id, data) =>
    authFetch(`${API_URL}/api/tournaments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(handleRes),

  delete: (authFetch, id) =>
    authFetch(`${API_URL}/api/tournaments/${id}`, { method: 'DELETE' }).then(handleRes),

  start: (authFetch, id) =>
    authFetch(`${API_URL}/api/tournaments/${id}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).then(handleRes),

  getRegistration: (authFetch, tournamentId) =>
    authFetch(`${API_URL}/api/tournaments/${tournamentId}/registration`)
      .then((res) => {
        if (res.status === 404) return null
        return handleRes(res)
      }),

  register: (authFetch, tournamentId, rosterId) =>
    authFetch(`${API_URL}/api/tournaments/${tournamentId}/registration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rosterId }),
    }).then(handleRes),

  cancelRegistration: (authFetch, tournamentId) =>
    authFetch(`${API_URL}/api/tournaments/${tournamentId}/registration`, {
      method: 'DELETE',
    }).then(handleRes),

  getMine: (authFetch) =>
    authFetch(`${API_URL}/api/tournaments/mine`).then(handleRes),
}
