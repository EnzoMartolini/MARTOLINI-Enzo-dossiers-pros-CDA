const DDR = "https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion"
const c = (name) => ({ name, img: `${DDR}/${name}.png` })

const POOL = [
  "Jinx","Yasuo","Zed","Ahri","Thresh","Nautilus","Graves","Ekko",
  "Darius","Lux","Ezreal","Syndra","Azir","Jhin","Leona","Camille",
  "Fiora","Karma","Akali","Irelia","Orianna","Caitlyn","Vi","Renekton",
  "Rengar","Garen","Blitzcrank","Aphelios","Samira","LeeSin","Xayah","Rakan",
]

const TEAMS = [
  "Team Alpha","Team Beta","Team Nova","Team Storm",
  "Team Blaze","Team Void","Team Prime","Team Neon",
  "Team Rift","Team Surge","Team Aether","Team Vortex",
  "Team Nexus","Team Titan","Team Phantom","Team Valor",
]

const ROUND_NAMES = ["Huitièmes de finale","Quarts de finale","Demi-finales","Finale"]

// Picks 5 champions deterministically from the pool based on seed
function deterministicPicks(seed, count) {
  const result = []
  for (let i = 0; i < count; i++) {
    result.push(c(POOL[(seed * 7 + i * 13) % POOL.length]))
  }
  return result
}

/**
 * Génère un bracket depuis une liste de vraies équipes inscrites.
 * L'ordre est randomisé à chaque appel.
 * Les matchs du premier tour sont SCHEDULED (jouables par l'organisateur).
 * Les tours suivants sont en attente (TBD).
 *
 * @param {{ name: string, tag: string }[]} teams
 */
export function generateBracketFromTeams(teams) {
  const shuffled = [...teams].sort(() => Math.random() - 0.5)
  const maxTeams  = shuffled.length
  const numRounds = Math.log2(maxTeams)
  const rounds    = []

  // Tour 1 : les paires sont tirées au sort
  const r1Matches = []
  for (let m = 0; m < maxTeams / 2; m++) {
    r1Matches.push({
      id:        `r0m${m}`,
      team1:     { name: shuffled[m * 2].name,     tag: shuffled[m * 2].tag,     score: 0 },
      team2:     { name: shuffled[m * 2 + 1].name, tag: shuffled[m * 2 + 1].tag, score: 0 },
      winner:    null,
      completed: false,
      started:   false,   // organizer must click "Lancer" first
      pending:   false,
    })
  }
  rounds.push({
    id:      "r0",
    name:    ROUND_NAMES[ROUND_NAMES.length - numRounds],
    matches: r1Matches,
  })

  // Tours suivants : adversaires inconnus jusqu'à résolution des matchs précédents
  for (let r = 1; r < numRounds; r++) {
    const matchCount = maxTeams / Math.pow(2, r + 1)
    const matches = []
    for (let m = 0; m < matchCount; m++) {
      matches.push({
        id:        `r${r}m${m}`,
        team1:     { name: "À déterminer", tag: "???", score: 0 },
        team2:     { name: "À déterminer", tag: "???", score: 0 },
        winner:    null,
        completed: false,
        started:   false,
        pending:   true,  // not playable until previous round resolved
      })
    }
    rounds.push({
      id:      `r${r}`,
      name:    ROUND_NAMES[ROUND_NAMES.length - (numRounds - r)],
      matches,
    })
  }

  return { rounds }
}

export function generateMockBracket(maxTeams) {
  const numRounds = Math.log2(maxTeams)
  const teams = TEAMS.slice(0, maxTeams)
  const rounds = []

  let currentTeams = [...teams]

  for (let r = 0; r < numRounds; r++) {
    const matchCount = currentTeams.length / 2
    const nextTeams = []
    const matches = []
    const roundLabel = ROUND_NAMES[ROUND_NAMES.length - (numRounds - r)]

    for (let m = 0; m < matchCount; m++) {
      const t1 = currentTeams[m * 2]
      const t2 = currentTeams[m * 2 + 1]
      // Deterministic winner: alternates based on round + match index
      const winner = (r + m) % 2 === 0 ? "team1" : "team2"
      nextTeams.push(winner === "team1" ? t1 : t2)

      const seed = r * 100 + m
      matches.push({
        id: `r${r}m${m}`,
        team1: { name: t1, score: winner === "team1" ? 1 : 0 },
        team2: { name: t2, score: winner === "team2" ? 1 : 0 },
        winner,
        completed: true,
        picks_bans: {
          team1: { bans: deterministicPicks(seed,     5), picks: deterministicPicks(seed + 50, 5) },
          team2: { bans: deterministicPicks(seed + 1, 5), picks: deterministicPicks(seed + 51, 5) },
        },
      })
    }

    rounds.push({ id: `r${r}`, name: roundLabel, matches })
    currentTeams = nextTeams
  }

  return { rounds }
}
