import { API_URL, apiFetch } from './api.js'

export const teamsService = {
  getAll: (search) =>
    apiFetch(`/api/teams${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  getById: (id) => apiFetch(`/api/teams/${id}`),

  getMine: (authFetch) =>
    authFetch(`${API_URL}/api/teams/mine`)
      .then((res) => {
        if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
        return res.json()
      }),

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

  invite: (authFetch, teamId, username) =>
    authFetch(`${API_URL}/api/request/${teamId}/invites`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ targetUsername: username }),
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.json()
    }),

  kickMember: (authFetch, teamId, username) =>
    authFetch(`${API_URL}/api/teams/${teamId}/members/${encodeURIComponent(username)}`, {
      method: 'DELETE',
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.status === 204 ? null : res.json()
    }),

  transferOwner: (authFetch, teamId, username) =>
    authFetch(`${API_URL}/api/teams/${teamId}/captain`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ newCaptain: username }),
    }).then((res) => {
      if (!res.ok) return res.json().then((e) => Promise.reject(new Error(e.message)))
      return res.json()
    }),

  getMatches: (teamId) =>
    apiFetch(`/api/teams/${teamId}/matches`),
}