import {describe, expect, it} from "vitest"
import type {GameSummary, ScoreSheet} from "./api"
import {emptySheet, totalScore} from "./scoring"
import {playerStats} from "./stats"

// Claude: the empty sheet scores -1, so bonus points set the total directly.
const sheet = (total: number): ScoreSheet => ({...emptySheet, bonusPoints: total - totalScore(emptySheet)})

function game(playerCount: number, scores: [string, number][]): GameSummary {
  return {
    game: {_id: crypto.randomUUID(), owner: "o", playerCount, createdAt: ""},
    players: scores.map(([name, total]) => ({score: crypto.randomUUID(), name, avatar: `preset:${name.trim()}`, sheet: sheet(total), canEdit: true}))
  } as unknown as GameSummary
}

describe("playerStats", () => {
  it("counts finished games, wins, average and best by name", () => {
    const stats = playerStats([
      game(2, [["Alice", 40], ["bob ", 30]]),
      game(2, [["alice", 26], ["Bob", 30]]),
      game(3, [["Alice", 99], ["Bob", 1]]) // Unfinished: left out.
    ])
    // Wins tie, so the higher average comes first. Bob's latest name was "bob ".
    expect(stats).toEqual([
      {name: "Alice", avatar: "preset:Alice", games: 2, wins: 1, average: 33, best: 40},
      {name: "bob", avatar: "preset:bob", games: 2, wins: 1, average: 30, best: 30}
    ])
  })

  it("counts ties as wins for everyone tied, but not solo games", () => {
    const stats = playerStats([game(2, [["A", 10], ["B", 10]]), game(1, [["A", 50]])])
    expect(stats.find((s) => s.name === "A")!.wins).toBe(1)
    expect(stats.find((s) => s.name === "B")!.wins).toBe(1)
  })
})
