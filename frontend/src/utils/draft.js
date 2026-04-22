/**
 * Retourne le label de la phase de draft en cours selon le step (0-19).
 * @param {number} step
 * @returns {string}
 */
export function getPhaseLabel(step) {
  if (step >= 16) return "Phase 2 — Picks"
  if (step >= 12) return "Phase 2 — Bans"
  if (step >= 6)  return "Phase 1 — Picks"
  return "Phase 1 — Bans"
}

/**
 * Filtre la liste de champions selon une recherche textuelle et un rôle.
 * @param {string[]} champions
 * @param {{ search: string, roleFilter: string, roleMap: Record<string, string[]> }} options
 * @returns {string[]}
 */
export function filterChampions(champions, { search = "", roleFilter = "ALL", roleMap = {} }) {
  return champions.filter((c) => {
    const matchSearch = c.toLowerCase().includes(search.toLowerCase())
    const matchRole   = roleFilter === "ALL" || (roleMap[roleFilter] ?? []).includes(c)
    return matchSearch && matchRole
  })
}
