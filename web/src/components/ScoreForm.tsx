import {useState} from "react"
import type {ScoreSheet} from "../api"
import {errorMessage} from "../client"
import {categories, type Category, signed, totalScore, warnings} from "../scoring"
import {AvatarPicker} from "./Avatar"
import {CategoryIcon} from "./CategoryIcon"
import {CountPopup} from "./CountPopup"

/** The score pad: one row per category, showing its points as the player counts. */
export function ScoreForm(props: {
  title: string
  initialName: string
  initialAvatar: string
  initialSheet: ScoreSheet
  submitLabel: string
  onSubmit: (name: string, avatar: string, sheet: ScoreSheet) => Promise<void>
  onCancel?: () => void
  onRemove?: () => Promise<void>
}) {
  const [name, setName] = useState(props.initialName)
  const [avatar, setAvatar] = useState(props.initialAvatar)
  const [sheet, setSheet] = useState(props.initialSheet)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Category | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(await errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="card score-form"
      onSubmit={(e) => {
        e.preventDefault()
        void run(() => props.onSubmit(name.trim(), avatar, sheet))
      }}
    >
      <h2>{props.title}</h2>
      <div className="player-row">
        <AvatarPicker avatar={avatar} name={name} onChange={setAvatar} />
        <label className="field grow">
          <span>Player</span>
          <input value={name} maxLength={40} placeholder="Name" onChange={(e) => setName(e.target.value)} required autoFocus={!props.initialName} />
        </label>
      </div>

      <ul className="pad">
        {categories.map((category) => {
          const points = category.points(sheet)
          const warning = warnings(sheet)[category.key]
          return (
            <li key={category.key}>
              <button type="button" className="pad-row" onClick={() => setOpen(category)}>
                <CategoryIcon category={category.key} house={sheet.house} />
                <span className="pad-label">
                  <span>{category.label}</span>
                  {category.hint && <span className="muted small">{category.hint}</span>}
                </span>
                <span className={`cell ${warning ? "warn" : ""}`}>
                  <span className="cell-count">{sheet[category.key]}</span>
                  {category.key === "rooms" && <span className="cell-note">{sheet.house.toLowerCase()}</span>}
                </span>
                <span className={`points ${points < 0 ? "negative" : points > 0 ? "positive" : ""}`}>{signed(points)}</span>
              </button>
              {warning && <p className="pad-warning">{warning}</p>}
            </li>
          )
        })}
      </ul>
      {open && <CountPopup who={name.trim()} category={open} sheet={sheet} setSheet={setSheet} onClose={() => setOpen(null)} />}

      <div className="form-footer">
        <div className="total">
          Total <strong>{totalScore(sheet)}</strong>
        </div>
        <div className="row">
          {props.onCancel && (
            <button type="button" className="button" onClick={props.onCancel} disabled={busy}>
              Cancel
            </button>
          )}
          <button className="button primary" disabled={busy || !name.trim()}>
            {busy ? "Saving…" : props.submitLabel}
          </button>
        </div>
        {error && <p className="error">{error}</p>}
        {props.onRemove && (
          <button type="button" className="link-button danger" disabled={busy} onClick={() => void run(props.onRemove!)}>
            Remove this score
          </button>
        )}
      </div>
    </form>
  )
}
