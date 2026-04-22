import { getPhaseLabel, filterChampions } from "./draft"

describe("getPhaseLabel", () => {
  it("returns the correct phase at each boundary", () => {
    expect(getPhaseLabel(0)).toBe("Phase 1 — Bans")
    expect(getPhaseLabel(6)).toBe("Phase 1 — Picks")
    expect(getPhaseLabel(12)).toBe("Phase 2 — Bans")
    expect(getPhaseLabel(16)).toBe("Phase 2 — Picks")
  })
})

describe("filterChampions", () => {
  const champs = ["Ahri", "Akali", "Zed", "Yasuo", "Lux"]
  const roleMap = { Mid: ["Ahri", "Akali", "Zed", "Yasuo", "Lux"], ADC: ["Caitlyn"] }

  it("returns all when no filter", () => {
    expect(filterChampions(champs, {})).toHaveLength(5)
  })

  it("filters by search and role combined", () => {
    expect(filterChampions(champs, { search: "a", roleFilter: "Mid", roleMap })).toEqual(["Ahri", "Akali", "Yasuo"])
  })

  it("returns empty array when role has no matching champions", () => {
    expect(filterChampions(champs, { roleFilter: "ADC", roleMap })).toHaveLength(0)
  })
})
