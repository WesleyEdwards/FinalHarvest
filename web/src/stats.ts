import type {GameSummary} from "./api"
import {places, totalScore} from "./scoring"

export interface PlayerStats {
  name: string
  avatar: string
  games: number
  wins: number
  average: number
  best: number
}

/**
 * Returns each player's record across the finished games in [history], most wins first. Players are matched by name,
 * ignoring case and surrounding spaces, and shown with the name and picture they used most recently.
 */
export function playerStats(history: GameSummary[]): PlayerStats[] {
  const byName = new Map<string, {name: string; avatar: string; totals: number[]; wins: number}>()
  // Claude: history is newest first, so the first name seen for a player is their latest.
  for (const {game, players} of history) {
    if (players.length < game.playerCount) continue
    const totals = players.map((p) => totalScore(p.sheet!))
    const place = places(totals)
    players.forEach((p, i) => {
      const key = p.name.trim().toLowerCase()
      const entry = byName.get(key) ?? {name: p.name.trim(), avatar: p.avatar, totals: [], wins: 0}
      entry.totals.push(totals[i])
      if (place[i] === 1 && players.length > 1) entry.wins++
      byName.set(key, entry)
    })
  }
  return [...byName.values()]
    .map(({name, avatar, totals, wins}) => ({
      name,
      avatar,
      games: totals.length,
      wins,
      average: totals.reduce((a, b) => a + b, 0) / totals.length,
      best: Math.max(...totals)
    }))
    .sort((a, b) => b.wins - a.wins || b.average - a.average)
}
