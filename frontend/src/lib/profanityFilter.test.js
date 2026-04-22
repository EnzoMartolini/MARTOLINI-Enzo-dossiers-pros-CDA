import { containsProfanity } from "./profanityFilter"

describe("containsProfanity", () => {
  it("returns false for clean text", () => {
    expect(containsProfanity("TeamAlpha")).toBe(false)
  })

  it("detects profanity (FR and EN)", () => {
    expect(containsProfanity("merde")).toBe(true)
    expect(containsProfanity("fuck")).toBe(true)
  })

  it("is case-insensitive", () => {
    expect(containsProfanity("FUCK")).toBe(true)
  })

  it("strips accents before matching", () => {
    expect(containsProfanity("mèrde")).toBe(true)
  })

  it("detects profanity embedded in a longer string", () => {
    expect(containsProfanity("TeamFuck123")).toBe(true)
  })
})
