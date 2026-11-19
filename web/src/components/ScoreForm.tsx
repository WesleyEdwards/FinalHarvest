import {useState} from "react"
import type {HouseType, ScoreSheet} from "../api"
import {errorMessage} from "../client"
import {categories, type Category, totalScore, warnings} from "../scoring"
import {AvatarPicker} from "./Avatar"
import {CategoryIcon} from "./CategoryIcon"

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
        {categories.map((category) => (
          <CategoryRow key={category.key} category={category} sheet={sheet} setSheet={setSheet} warning={warnings(sheet)[category.key]} />
        ))}
      </ul>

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

function CategoryRow(props: {category: Category; sheet: ScoreSheet; setSheet: (s: ScoreSheet) => void; warning?: string}) {
  const {category, sheet, setSheet, warning} = props
  const value = sheet[category.key]
  // Claude: the same limits the server checks.
  const [min, max] = category.allowNegative ? [-99, 999] : [0, 99]
  const set = (n: number) => setSheet({...sheet, [category.key]: Math.max(min, Math.min(max, n))})
  // Claude: what's typed, while it's being typed, so "-" can stand on its way to "-5".
  const [typed, setTyped] = useState<string | null>(null)
  const points = category.points(sheet)
  return (
    <li className="pad-row">
      <CategoryIcon category={category.key} house={sheet.house} />
      <div className="pad-label">
        <span>{category.label}</span>
        {category.hint && <span className="muted small">{category.hint}</span>}
      </div>
      <div className="stepper">
        <button type="button" aria-label={`Fewer ${category.label}`} onClick={() => set(value - 1)} disabled={value <= min}>
          −
        </button>
        <input
          aria-label={category.label}
          inputMode={category.allowNegative ? "text" : "numeric"}
          value={typed ?? String(value)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const text = e.target.value.trim()
            if (!/^-?\d*$/.test(text) || (text.startsWith("-") && !category.allowNegative)) return
            setTyped(text)
            set(Number.parseInt(text, 10) || 0)
          }}
          onBlur={() => setTyped(null)}
        />
        <button type="button" aria-label={`More ${category.label}`} onClick={() => set(value + 1)} disabled={value >= max}>
          +
        </button>
      </div>
      <span className={`points ${points < 0 ? "negative" : ""}`}>{points > 0 ? `+${points}` : points}</span>
      {warning && <p className="pad-warning">{warning}</p>}
      {category.key === "rooms" && <HousePicker house={sheet.house} setHouse={(house) => setSheet({...sheet, house})} />}
    </li>
  )
}

function HousePicker({house, setHouse}: {house: HouseType; setHouse: (h: HouseType) => void}) {
  const houses: HouseType[] = ["Wood", "Clay", "Stone"]
  return (
    <div className="segmented small" role="radiogroup" aria-label="House">
      {houses.map((h) => (
        <button key={h} type="button" role="radio" aria-checked={h === house} className={h === house ? "on" : ""} onClick={() => setHouse(h)}>
          {h}
        </button>
      ))}
    </div>
  )
}
