import { API_URL, apiFetch } from './api.js'

export const teamsService = {
  getAll: (search) =>
    apiFetch(`/api/teams${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  getById: (id) => apiFetch(`/api/teams/${id}`),

  create: (authFetch, { name, tag }) =>
    authFetch(`${API_URL}/api/teams`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, tag }),
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.json()
    }),

  joinRequest: (authFetch, teamId) =>
    authFetch(`${API_URL}/api/request/${teamId}/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.json()
    }),
}