import { winRate, rankLabel, filterPlayers } from "./player"

describe("winRate", () => {
  it("returns 0 when no games played", () => {
    expect(winRate(0, 0)).toBe(0)
  })

  it("calculates correctly and rounds", () => {
    expect(winRate(1, 3)).toBe(25)
    expect(winRate(2, 3)).toBe(40)
  })
})

describe("rankLabel", () => {
  it("includes division when present", () => {
    expect(rankLabel({ rank: "Gold", division: "II", lp: 45 })).toBe("Gold II — 45 LP")
  })

  it("omits division when null (Challenger/Master)", () => {
    expect(rankLabel({ rank: "Challenger", division: null, lp: 1200 })).toBe("Challenger 1200 LP")
  })
})

describe("filterPlayers", () => {
  const players = [
    { username: "Faker",  riotName: "Faker#KR1",  role: "Mid",    rank: "Challenger", isLookingForTeam: true  },
    { username: "Uzi",    riotName: "Uzi#CN1",    role: "ADC",    rank: "Diamond",    isLookingForTeam: false },
    { username: "Caps",   riotName: "Caps#EUW",   role: "Mid",    rank: "Diamond",    isLookingForTeam: true  },
    { username: "Jankos", riotName: "Jankos#EUW", role: "Jungle", rank: "Platinum",   isLookingForTeam: false },
  ]

  it("returns all players when no filters", () => {
    expect(filterPlayers(players, {})).toHaveLength(4)
  })

  it("filters by search (username and riotName, case-insensitive)", () => {
    expect(filterPlayers(players, { search: "faker" })).toHaveLength(1)
    expect(filterPlayers(players, { search: "EUW" })).toHaveLength(2)
  })

  it("combines role, rank and lookingForTeam filters", () => {
    const result = filterPlayers(players, { roleFilter: "Mid", rankFilter: "Diamond" })
    expect(result).toHaveLength(1)
    expect(result[0].username).toBe("Caps")
  })

  it("returns empty array when nothing matches", () => {
    expect(filterPlayers(players, { search: "zzz" })).toHaveLength(0)
  })
})
