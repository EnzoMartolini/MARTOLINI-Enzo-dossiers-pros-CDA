const MW        = 176
const MH        = 64
const BASE_SLOT = 96
const CG        = 36

/**
 * Calcule la position top (px) d'une carte de match dans le bracket.
 * @param {number} round - Index du tour (0 = premier tour)
 * @param {number} index - Index du match dans le tour
 * @returns {number}
 */
export function matchTop(round, index) {
  const slotH = BASE_SLOT * Math.pow(2, round)
  return index * slotH + (slotH - MH) / 2
}

/**
 * Calcule la coordonnée Y du centre d'une carte de match.
 * @param {number} round
 * @param {number} index
 * @returns {number}
 */
export function matchCenterY(round, index) {
  return matchTop(round, index) + MH / 2
}

/**
 * Génère le chemin SVG des connecteurs entre les matchs du bracket.
 * @param {number} numRounds
 * @param {number} numR1Matches
 * @returns {string}
 */
export function buildConnectorPaths(numRounds, numR1Matches) {
  let path = ""
  for (let r = 0; r < numRounds - 1; r++) {
    const numMatches = numR1Matches / Math.pow(2, r)
    const rightX  = r * (MW + CG) + MW
    const barX    = rightX + CG / 2
    const nextX   = (r + 1) * (MW + CG)

    for (let i = 0; i < numMatches; i += 2) {
      const cy1    = matchCenterY(r, i)
      const cy2    = matchCenterY(r, i + 1)
      const exitCY = matchCenterY(r + 1, i / 2)

      path += `M ${barX} ${cy1} V ${cy2} `
      path += `M ${rightX} ${cy1} H ${barX} `
      path += `M ${rightX} ${cy2} H ${barX} `
      path += `M ${barX} ${exitCY} H ${nextX} `
    }
  }
  return path
}

export { MW, MH, BASE_SLOT, CG }
