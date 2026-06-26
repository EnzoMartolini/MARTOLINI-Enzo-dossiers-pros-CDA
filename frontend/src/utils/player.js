/**
 * Calcule le winrate en % (0-100). Retourne 0 si aucune partie jouée.
 * @param {number} wins
 * @param {number} losses
 * @returns {number}
 */
export function winRate(wins, losses) {
  const total = wins + losses
  return total === 0 ? 0 : Math.round((wins / total) * 100)
}

/**
 * Formate le label de rang affiché dans le détail joueur.
 * @param {{ rank: string, division: string|null, lp: number }} player
 * @returns {string}
 */
export function rankLabel(player) {
  if (!player.division) return `${player.rank} ${player.lp} LP`
  return `${player.rank} ${player.division} — ${player.lp} LP`
}

/**
 * Filtre une liste de joueurs selon critères multiples.
 * @param {Array} players
 * @param {{ search: string, roleFilter: string|null, rankFilter: string|null, lookingForTeam: boolean }} filters
 * @returns {Array}
 */
export function filterPlayers(players, { search = "", roleFilter = null, rankFilter = null, lookingForTeam = false }) {
  const q = search.toLowerCase()
  return players.filter((p) => {
    if (q && !p.username.toLowerCase().includes(q) && !(p.riotName ?? "").toLowerCase().includes(q)) return false
    if (roleFilter && p.role !== roleFilter) return false
    if (rankFilter && p.rank !== rankFilter) return false
    if (lookingForTeam && !p.isLookingForTeam) return false
    return true
  })
}
