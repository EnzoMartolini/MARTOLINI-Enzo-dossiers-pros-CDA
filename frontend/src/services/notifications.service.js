import { API_URL } from './api.js'

export const notificationsService = {
  getAll: (authFetch) =>
    authFetch(`${API_URL}/api/request/notifications`).then((r) => r.json()),

  accept: (authFetch, teamId, requestId) =>
    authFetch(`${API_URL}/api/request/${teamId}/requests/${requestId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'ACCEPTED' }),
    }).then((r) => r.json()),

  refuse: (authFetch, teamId, requestId) =>
    authFetch(`${API_URL}/api/request/${teamId}/requests/${requestId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: 'REFUSED' }),
    }).then((r) => r.json()),
}
