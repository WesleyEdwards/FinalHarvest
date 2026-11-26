import {type CSSProperties, useState} from "react"
import type {ScoreSheet} from "../api"
import {errorMessage} from "../client"
import {categories, type CountKey, emptySheet, signed, totalScore, warnings} from "../scoring"
import {CategoryIcon} from "./CategoryIcon"
import {CountPopup, Popup} from "./CountPopup"

// Claude: Agricola's player colors, so each column reads like the pieces on the table.
const playerColors = ["#7d4bb0", "#e0a92e", "#3f8a3a", "#c0392b", "#2f6fb5", "#8a8170"]
const playerStyle = (index: number) => ({"--player": playerColors[index], "--player-text": "#fff"}) as CSSProperties

/** A table for entering several players' scores on one phone: a column per player, a row per category. */
export function AllScoresForm(props: {
  playerCount: number
  firstName: string
  onSubmitOne: (name: string, sheet: ScoreSheet) => Promise<void>
  onDone: () => void
  onCancel: () => void
}) {
  // Claude: [color] stays with its player, so a column keeps its color when a failed submit drops the ones before it.
  const [players, setPlayers] = useState(() =>
    Array.from({length: props.playerCount}, (_, i) => ({name: i === 0 ? props.firstName : "", sheet: emptySheet, color: i}))
  )
  const [open, setOpen] = useState<{player: number; key: CountKey | "name"} | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const update = (index: number, change: Partial<{name: string; sheet: ScoreSheet}>) =>
    setPlayers(players.map((p, i) => (i === index ? {...p, ...change} : p)))

  const submit = async () => {
    setBusy(true)
    setError(null)
    // Claude: sent one by one, dropping each once it's in, so a retry after a failure doesn't add anyone twice.
    let left = players
    try {
      for (const p of players) {
        await props.onSubmitOne(p.name.trim(), p.sheet)
        left = left.slice(1)
      }
      props.onDone()
    } catch (e) {
      setPlayers(left)
      setError(await errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const nameOf = (index: number) => players[index].name.trim() || `Player ${players[index].color + 1}`
  const unnamed = players.some((p) => !p.name.trim())
  const openCategory = open && categories.find((c) => c.key === open.key)

  return (
    <>
      <form
        className="card score-form"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <h2>Everyone's scores</h2>
        <div className="table-scroll">
          <table className="all-scores">
            <colgroup>
              <col className="label-col" />
              {players.map((p) => (
                <col key={p.color} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th />
                {players.map((p, i) => (
                  <th key={p.color} style={playerStyle(p.color)}>
                    <button type="button" className={`name-cell ${p.name.trim() ? "" : "unnamed"}`} onClick={() => setOpen({player: i, key: "name"})}>
                      {nameOf(i)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.key}>
                  <th scope="row">
                    <span className="row-label">
                      <CategoryIcon category={category.key} house="Wood" size={26} />
                      {category.label}
                    </span>
                  </th>
                  {players.map((p, i) => {
                    const points = category.points(p.sheet)
                    const warning = warnings(p.sheet)[category.key]
                    return (
                      <td key={p.color} style={playerStyle(p.color)}>
                        <button
                          type="button"
                          className={`cell ${warning ? "warn" : ""}`}
                          title={warning}
                          aria-label={`${nameOf(i)}: ${p.sheet[category.key]} ${category.label}, ${points} points`}
                          onClick={() => setOpen({player: i, key: category.key})}
                        >
                          <span className="cell-count">{p.sheet[category.key]}</span>
                          {points !== 0 && <span className={`cell-points ${points < 0 ? "negative" : "positive"}`}>{signed(points)}</span>}
                          {category.key === "rooms" && <span className="cell-note">{p.sheet.house.toLowerCase()}</span>}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {players.map((p) => (
                  <td key={p.color} style={playerStyle(p.color)}>
                    <span className="total-cell">{totalScore(p.sheet)}</span>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="form-footer">
          {unnamed && <p className="muted small center">Tap each player's name to set it.</p>}
          <div className="row">
            <button type="button" className="button" onClick={props.onCancel} disabled={busy}>
              Cancel
            </button>
            <button className="button primary" disabled={busy || unnamed}>
              {busy ? "Saving…" : "Submit scores"}
            </button>
          </div>
          {error && <p className="error">{error}</p>}
        </div>
      </form>

      {open &&
        (openCategory ? (
          <CountPopup
            key={`${open.player}-${openCategory.key}`}
            who={nameOf(open.player)}
            category={openCategory}
            sheet={players[open.player].sheet}
            setSheet={(sheet) => update(open.player, {sheet})}
            onClose={() => setOpen(null)}
            style={playerStyle(players[open.player].color)}
          />
        ) : (
          <Popup style={playerStyle(players[open.player].color)} onClose={() => setOpen(null)}>
            <form method="dialog" className="name-form">
              <label className="dialog-title" htmlFor="player-name">
                <div>
                  <div className="dialog-player">Player {players[open.player].color + 1}</div>
                  <div>What's their name?</div>
                </div>
              </label>
              <input
                id="player-name"
                autoFocus
                value={players[open.player].name}
                maxLength={40}
                autoComplete="off"
                onFocus={(e) => e.target.select()}
                onChange={(e) => update(open.player, {name: e.target.value})}
              />
              <button className="button primary">Done</button>
            </form>
          </Popup>
        ))}
    </>
  )
}
