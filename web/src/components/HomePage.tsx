import {useEffect, useState} from "react"
import {Link, useNavigate} from "react-router-dom"
import type {GameSummary, User} from "../api"
import {errorMessage, load, save, type Session} from "../client"
import {places, totalScore} from "../scoring"
import {playerStats} from "../stats"
import {Avatar} from "./Avatar"

const PLAYER_COUNT_KEY = "harvest-player-count"
const TAB_KEY = "harvest-home-tab"

export function HomePage({session, user}: {session: Session; user: User}) {
  const {api} = session
  const navigate = useNavigate()
  const [playerCount, setPlayerCount] = useState(() => load(PLAYER_COUNT_KEY, 3))
  const [history, setHistory] = useState<GameSummary[] | null>(null)
  const [tab, setTab] = useState<"games" | "players">(() => load(TAB_KEY, "games"))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.game
      .gameHistory()
      .then(setHistory)
      .catch(async (e) => setError(await errorMessage(e)))
  }, [api])

  const start = async () => {
    setBusy(true)
    setError(null)
    try {
      save(PLAYER_COUNT_KEY, playerCount)
      const game = await api.game.createGame({playerCount})
      navigate(`/g/${game._id}`)
    } catch (e) {
      setError(await errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <header className="top">
        <span className="brand">
          <img src="/icon.svg" alt="" width={28} height={28} /> Final Harvest
        </span>
        <Link to="/profile" className="profile-link" aria-label="Your profile">
          <Avatar avatar={user.avatar} name={user.name} size={36} />
        </Link>
      </header>

      <section className="card">
        <h2>New game</h2>
        <p className="muted small">After you play, start a game here. Everyone scans its code to enter their own score.</p>
        <div className="field">
          <span>How many played?</span>
          <div className="segmented" role="radiogroup" aria-label="Players">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={n === playerCount} className={n === playerCount ? "on" : ""} onClick={() => setPlayerCount(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <button className="button primary" onClick={start} disabled={busy}>
          {busy ? "Starting…" : "Start scoring"}
        </button>
        {error && <p className="error">{error}</p>}
      </section>

      <div className="segmented tabs" role="tablist">
        {(["games", "players"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "on" : ""}
            onClick={() => {
              setTab(t)
              save(TAB_KEY, t)
            }}
          >
            {t === "games" ? "Past games" : "Players"}
          </button>
        ))}
      </div>

      {tab === "players" && history && <Stats history={history} />}

      <section hidden={tab !== "games"}>
        {history === null && !error && <p className="muted">Loading…</p>}
        {history?.length === 0 && <p className="muted">No games yet. Start one above after your next game.</p>}
        <ul className="history">
          {history?.map(({game, players}) => {
            const totals = players.map((p) => totalScore(p.sheet!))
            const place = places(totals)
            const ranked = players.map((p, i) => ({...p, total: totals[i], place: place[i]})).sort((a, b) => a.place - b.place)
            const waiting = game.playerCount - players.length
            return (
              <li key={game._id}>
                <Link to={`/g/${game._id}`} className="card history-item">
                  <div className="history-head">
                    <span>{new Date(game.createdAt).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric", year: "numeric"})}</span>
                    {waiting > 0 && <span className="pill">Waiting for {waiting}</span>}
                  </div>
                  {ranked.length === 0 ? (
                    <span className="muted">No scores yet</span>
                  ) : (
                    <span className="history-players">
                      {ranked.map((p) => (
                        <span key={p.score} className={waiting === 0 && p.place === 1 ? "winner" : ""}>
                          <Avatar avatar={p.avatar} name={p.name} size={22} />
                          {p.name} {p.total}
                        </span>
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}

function Stats({history}: {history: GameSummary[]}) {
  const stats = playerStats(history)
  if (stats.length === 0) return <p className="muted">Records show up here once you've finished a game.</p>
  return (
    <section className="card">
      <table className="stats">
        <thead>
          <tr>
            <th>Player</th>
            <th>Games</th>
            <th>Wins</th>
            <th>Avg</th>
            <th>Best</th>
          </tr>
        </thead>
        <tbody>
          {stats.map((s) => (
            <tr key={s.name}>
              <td>
                <span className="stats-name">
                  <Avatar avatar={s.avatar} name={s.name} size={24} />
                  {s.name}
                </span>
              </td>
              <td>{s.games}</td>
              <td>{s.wins}</td>
              <td>{Math.round(s.average)}</td>
              <td>{s.best}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">From finished games, matching players by name.</p>
    </section>
  )
}
