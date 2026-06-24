import { apiFetch } from './api.js'
import { API_URL } from './api.js'

export const adminService = {
  getStats: (authFetch) =>
    authFetch(`${API_URL}/api/admin/stats`).then((r) => r.json()),

  getUsers: ({ page = 1, limit = 20, username = '', role = '' } = {}) => {
    const p = new URLSearchParams({ page, limit })
    if (username) p.set('username', username)
    if (role)     p.set('role', role)
    return apiFetch(`/api/users?${p}`)
  },

  getTeams: ({ page = 1, limit = 20, name = '' } = {}) => {
    const p = new URLSearchParams({ page, limit })
    if (name) p.set('name', name)
    return apiFetch(`/api/teams?${p}`)
  },

  getTournaments: ({ status = '' } = {}) => {
    const p = new URLSearchParams()
    if (status) p.set('status', status)
    return apiFetch(`/api/tournaments?${p}`)
  },

  deleteUser: (authFetch, id) =>
    authFetch(`${API_URL}/api/admin/users/${id}`, { method: 'DELETE' }).then((r) => r.json()),

  updateUserRole: (authFetch, id, role) =>
    authFetch(`${API_URL}/api/admin/users/${id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    }).then((r) => r.json()),

  deleteTeam: (authFetch, id) =>
    authFetch(`${API_URL}/api/admin/teams/${id}`, { method: 'DELETE' }).then((r) => r.json()),

  deleteTournament: (authFetch, id) =>
    authFetch(`${API_URL}/api/admin/tournaments/${id}`, { method: 'DELETE' }).then((r) => r.json()),

  cancelTournament: (authFetch, id) =>
    authFetch(`${API_URL}/api/admin/tournaments/${id}/cancel`, { method: 'PATCH' }).then((r) => r.json()),
}
