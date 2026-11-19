import type {HouseType, ScoreSheet} from "./api"

/** A sheet for a player who hasn't counted anything yet: the starting two wooden rooms and two family members. */
export const emptySheet: ScoreSheet = {
  fields: 0,
  pastures: 0,
  grain: 0,
  vegetables: 0,
  sheep: 0,
  boar: 0,
  cattle: 0,
  unusedSpaces: 0,
  fencedStables: 0,
  rooms: 2,
  house: "Wood",
  familyMembers: 2,
  beggingCards: 0,
  cardPoints: 0,
  bonusPoints: 0
}

/**
 * Returns -1 for having none, or else how many of [starts] (the counts that earn 1, 2, 3 and 4 points) [count]
 * reaches.
 */
function banded(count: number, starts: [number, number, number, number]): number {
  if (count < starts[0]) return -1
  return starts.filter((start) => count >= start).length
}

const roomPoints: Record<HouseType, number> = {Wood: 0, Clay: 1, Stone: 2}

export type CountKey = Exclude<keyof ScoreSheet, "house">

export interface Category {
  key: CountKey
  label: string
  hint: string
  points: (sheet: ScoreSheet) => number
  /** Points can be negative (cards that cost points). */
  allowNegative?: boolean
}

/** Agricola's end-of-game scoring, in score-pad order. */
export const categories: Category[] = [
  {key: "fields", label: "Fields", hint: "Plowed tiles", points: (s) => banded(s.fields, [2, 3, 4, 5])},
  {key: "pastures", label: "Pastures", hint: "Fenced areas", points: (s) => banded(s.pastures, [1, 2, 3, 4])},
  {key: "grain", label: "Grain", hint: "Incl. planted", points: (s) => banded(s.grain, [1, 4, 6, 8])},
  {key: "vegetables", label: "Vegetables", hint: "Incl. planted", points: (s) => banded(s.vegetables, [1, 2, 3, 4])},
  {key: "sheep", label: "Sheep", hint: "", points: (s) => banded(s.sheep, [1, 4, 6, 8])},
  {key: "boar", label: "Wild boar", hint: "", points: (s) => banded(s.boar, [1, 3, 5, 7])},
  {key: "cattle", label: "Cattle", hint: "", points: (s) => banded(s.cattle, [1, 2, 4, 6])},
  {key: "unusedSpaces", label: "Unused spaces", hint: "−1 each", points: (s) => -s.unusedSpaces},
  {key: "fencedStables", label: "Fenced stables", hint: "+1 each", points: (s) => s.fencedStables},
  {key: "rooms", label: "Rooms", hint: "Clay +1, stone +2", points: (s) => s.rooms * roomPoints[s.house]},
  {key: "familyMembers", label: "Family members", hint: "+3 each", points: (s) => 3 * s.familyMembers},
  {key: "beggingCards", label: "Begging cards", hint: "−3 each", points: (s) => -3 * s.beggingCards},
  {key: "cardPoints", label: "Card points", hint: "From cards", points: (s) => s.cardPoints, allowNegative: true},
  {key: "bonusPoints", label: "Bonus points", hint: "Other bonuses", points: (s) => s.bonusPoints, allowNegative: true}
]

export function totalScore(sheet: ScoreSheet): number {
  return categories.reduce((sum, c) => sum + c.points(sheet), 0)
}

/**
 * Returns each player's place (1 for the winner), where tied players share a place: totals 40, 40, 31 give
 * places 1, 1, 3.
 */
export function places(totals: number[]): number[] {
  return totals.map((t) => 1 + totals.filter((other) => other > t).length)
}

/**
 * Returns a note for each row that breaks one of Agricola's limits, by row. These are only warnings: expansions and
 * some cards bend the rules, so a sheet with warnings can still be submitted.
 */
export function warnings(sheet: ScoreSheet): Partial<Record<CountKey, string>> {
  const found: Partial<Record<CountKey, string>> = {}
  if (sheet.rooms < 2) found.rooms = "Everyone starts with 2 rooms. Double-check?"
  if (sheet.familyMembers < 2 || sheet.familyMembers > 5) found.familyMembers = "Agricola has 2 to 5 family members. Double-check?"
  if (sheet.fencedStables > 4) found.fencedStables = "Agricola has only 4 stables. Double-check?"
  if (sheet.fields + sheet.rooms + sheet.unusedSpaces > 15) {
    found.unusedSpaces = "Fields, rooms and unused spaces add up to more than the farmyard's 15 spaces. Double-check?"
  }
  return found
}
