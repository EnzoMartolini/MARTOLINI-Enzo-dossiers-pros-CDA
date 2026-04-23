import { generateBracketFromTeams } from "./mockBracket"

const TEAMS_8 = Array.from({ length: 8 }, (_, i) => ({ name: `Team ${i}`, tag: `T${i}` }))

describe("generateBracketFromTeams", () => {
  it("generates log2(n) rounds", () => {
    expect(generateBracketFromTeams(TEAMS_8).rounds).toHaveLength(3)
    expect(generateBracketFromTeams(TEAMS_8.slice(0, 4)).rounds).toHaveLength(2)
  })

  it("first round has n/2 matches, all teams present", () => {
    const { rounds } = generateBracketFromTeams(TEAMS_8)
    expect(rounds[0].matches).toHaveLength(4)
    const names = rounds[0].matches.flatMap((m) => [m.team1.name, m.team2.name])
    TEAMS_8.forEach((t) => expect(names).toContain(t.name))
  })

  it("round 1 matches are playable (pending: false), subsequent rounds are TBD (pending: true)", () => {
    const { rounds } = generateBracketFromTeams(TEAMS_8)
    rounds[0].matches.forEach((m) => expect(m.pending).toBe(false))
    rounds.slice(1).flatMap((r) => r.matches).forEach((m) => expect(m.pending).toBe(true))
  })
})
