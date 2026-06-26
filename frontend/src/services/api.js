export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw Object.assign(new Error(err.message ?? 'Erreur serveur'), { status: res.status })
  }
  return res.json()
}