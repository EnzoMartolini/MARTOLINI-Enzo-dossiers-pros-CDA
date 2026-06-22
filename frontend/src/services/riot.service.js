import { apiFetch } from './api.js'

export const riotService = {
  getPlayer: (puuid) => apiFetch(`/api/riot/player/${encodeURIComponent(puuid)}`),
  search:    (riotId) => apiFetch(`/api/riot/search?riotId=${encodeURIComponent(riotId)}`),
}
