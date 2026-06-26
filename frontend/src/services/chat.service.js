import { API_URL } from './api.js'

export const chatService = {
  getConversations: (authFetch) =>
    authFetch(`${API_URL}/api/chat`)
      .then((r) => r.ok ? r.json() : []),

  getMessages: (authFetch, userId) =>
    authFetch(`${API_URL}/api/chat/${userId}`)
      .then((r) => r.ok ? r.json() : []),

  markRead: (authFetch, userId) =>
    authFetch(`${API_URL}/api/chat/${userId}/read`, { method: 'PATCH' }),
}
