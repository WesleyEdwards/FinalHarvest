import {describe, expect, it} from "vitest"
import {categories, emptySheet, places, totalScore, warnings} from "./scoring"

const points = (key: string, sheet: typeof emptySheet) => categories.find((c) => c.key === key)!.points(sheet)

describe("scoring", () => {
  it("scores an empty farm like the score pad", () => {
    // Seven -1s for having none of each, two family members.
    expect(totalScore(emptySheet)).toBe(-7 + 6)
  })

  it("bands goods by the score pad's thresholds", () => {
    const grain = [0, 1, 3, 4, 5, 6, 7, 8, 20].map((grain) => points("grain", {...emptySheet, grain}))
    expect(grain).toEqual([-1, 1, 1, 2, 2, 3, 3, 4, 4])
    const fields = [0, 1, 2, 3, 4, 5, 9].map((fields) => points("fields", {...emptySheet, fields}))
    expect(fields).toEqual([-1, -1, 1, 2, 3, 4, 4])
    const boar = [0, 1, 2, 3, 4, 5, 6, 7].map((boar) => points("boar", {...emptySheet, boar}))
    expect(boar).toEqual([-1, 1, 1, 2, 2, 3, 3, 4])
    const cattle = [0, 1, 2, 3, 4, 5, 6].map((cattle) => points("cattle", {...emptySheet, cattle}))
    expect(cattle).toEqual([-1, 1, 2, 2, 3, 3, 4])
  })

  it("scores rooms by the house's material", () => {
    expect(points("rooms", {...emptySheet, rooms: 4, house: "Wood"})).toBe(0)
    expect(points("rooms", {...emptySheet, rooms: 4, house: "Clay"})).toBe(4)
    expect(points("rooms", {...emptySheet, rooms: 4, house: "Stone"})).toBe(8)
  })

  it("adds up a typical farm", () => {
    const sheet = {
      ...emptySheet,
      fields: 4, pastures: 3, grain: 6, vegetables: 2, sheep: 5, boar: 3, cattle: 2,
      unusedSpaces: 1, fencedStables: 2, rooms: 4, house: "Stone" as const, familyMembers: 5,
      beggingCards: 1, cardPoints: 9, bonusPoints: 3
    }
    // 3 + 3 + 3 + 2 + 2 + 2 + 2 - 1 + 2 + 8 + 15 - 3 + 9 + 3
    expect(totalScore(sheet)).toBe(50)
  })

  it("warns about farms Agricola's rules don't allow", () => {
    expect(warnings(emptySheet)).toEqual({})
    expect(Object.keys(warnings({...emptySheet, rooms: 1, familyMembers: 6, fencedStables: 5})).sort()).toEqual(["familyMembers", "fencedStables", "rooms"])
    expect(warnings({...emptySheet, familyMembers: 1}).familyMembers).toBeDefined()
    expect(warnings({...emptySheet, fields: 6, rooms: 5, unusedSpaces: 4}).unusedSpaces).toBeUndefined()
    expect(warnings({...emptySheet, fields: 6, rooms: 5, unusedSpaces: 5}).unusedSpaces).toBeDefined()
  })

  it("lets tied players share a place", () => {
    expect(places([40, 31, 40, 12])).toEqual([1, 3, 1, 4])
  })
})
