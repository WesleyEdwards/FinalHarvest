import {type CSSProperties, type ReactNode, useEffect, useRef, useState} from "react"
import type {HouseType, ScoreSheet} from "../api"
import {type Category, countLimits, signed} from "../scoring"
import {CategoryIcon} from "./CategoryIcon"

/** Shows [children] in a modal dialog while mounted, and calls [onClose] when it's dismissed. */
export function Popup({style, onClose, children}: {style?: CSSProperties; onClose: () => void; children: ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="card cell-dialog" style={style} onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
      {/* Claude: the body fills the dialog, so a click landing on the dialog itself is on the backdrop. */}
      <div className="cell-dialog-body">
        {children}
        {/* Claude: last, so showModal focuses the content's first control instead. */}
        <button type="button" className="dialog-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          ✕
        </button>
      </div>
    </dialog>
  )
}

/** A popup asking how many of [category] [who] has, which closes as soon as a count is picked. */
export function CountPopup(props: {
  who?: string
  category: Category
  sheet: ScoreSheet
  setSheet: (sheet: ScoreSheet) => void
  onClose: () => void
  style?: CSSProperties
}) {
  const {category, sheet, setSheet, onClose} = props
  return (
    <Popup style={props.style} onClose={onClose}>
      <div className="dialog-title">
        <CategoryIcon category={category.key} house={sheet.house} size={40} />
        <div>
          {props.who && <div className="dialog-player">{props.who}</div>}
          <div>How many {category.label.toLowerCase()}?</div>
        </div>
      </div>
      {category.key === "rooms" && <HousePicker house={sheet.house} setHouse={(house) => setSheet({...sheet, house})} />}
      <Keypad
        category={category}
        sheet={sheet}
        onPick={(n) => {
          setSheet({...sheet, [category.key]: n})
          onClose()
        }}
      />
    </Popup>
  )
}

function HousePicker({house, setHouse}: {house: HouseType; setHouse: (h: HouseType) => void}) {
  const houses: HouseType[] = ["Wood", "Clay", "Stone"]
  return (
    <div className="segmented" role="radiogroup" aria-label="House">
      {houses.map((h) => (
        <button key={h} type="button" role="radio" aria-checked={h === house} className={h === house ? "on" : ""} onClick={() => setHouse(h)}>
          {h}
        </button>
      ))}
    </div>
  )
}

/**
 * Shows a key per count, 0 alone on top and the rest in rows of three, each with the points it would score, and
 * calls [onPick] with the one tapped.
 *
 * A category with a top band offers 0 up to it, the last as "N+". Any other pages through its counts ten at a time.
 */
function Keypad({category, sheet, onPick}: {category: Category; sheet: ScoreSheet; onPick: (n: number) => void}) {
  const top = category.topBand
  const value = sheet[category.key]
  const [min, max] = countLimits(category)
  const [page, setPage] = useState(() => Math.floor(value / 10))
  const [first, last] = top === undefined ? [Math.max(min, page * 10), Math.min(max, page * 10 + 9)] : [0, top]
  const counts = Array.from({length: last - first + 1}, (_, i) => first + i)
  const current = top === undefined ? value : Math.min(value, top)

  // Claude: the arrows keep their space when hidden, so every keypad has the same size keys.
  return (
    <div className="keypad-pager">
      <button type="button" className="pager" aria-label="Lower numbers" disabled={top !== undefined || first <= min} onClick={() => setPage(page - 1)}>
        ‹
      </button>
      <div className="keypad">
        {counts.map((n) => {
          const points = category.points({...sheet, [category.key]: n})
          return (
            <button key={n} type="button" className={n === current ? "on" : ""} aria-pressed={n === current} onClick={() => onPick(n)}>
              <span className="key-count">{n === top ? `${n}+` : n}</span>
              {/* Claude: worth its own count (card points, stables) says nothing new. */}
              {points !== n && <span className="key-points">{signed(points)}</span>}
            </button>
          )
        })}
      </div>
      <button type="button" className="pager" aria-label="Higher numbers" disabled={top !== undefined || last >= max} onClick={() => setPage(page + 1)}>
        ›
      </button>
    </div>
  )
}
