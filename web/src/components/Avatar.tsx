import {type ReactNode, useState} from "react"
import {categoryDrawings} from "./CategoryIcon"

const meepleColors: Record<string, string> = {
  red: "#c0392b",
  blue: "#2f6fb5",
  green: "#3f8a3a",
  yellow: "#e0a92e",
  purple: "#7d4bb0",
  white: "#f4f1ea"
}

const drawings = categoryDrawings("Stone")

/** The pictures a player can pick instead of a photo, by preset id. */
const presets: Record<string, [string, ReactNode]> = {
  ...Object.fromEntries(
    Object.entries(meepleColors).map(([name, color]) => [
      `farmer-${name}`,
      [
        name === "white" ? "#cfc8b8" : "#efe6d6",
        <g fill={color} stroke={name === "white" ? "#9a917f" : "none"} strokeWidth="1">
          <circle cx="16" cy="10" r="5" />
          <path d="M16 15.5c-6.5 0-9.5 3-9.5 6.5l3 1-2 6.5h17l-2-6.5 3-1c0-3.5-3-6.5-9.5-6.5z" />
        </g>
      ]
    ])
  ),
  sheep: drawings.sheep,
  boar: drawings.boar,
  cattle: drawings.cattle,
  grain: drawings.grain,
  pumpkin: drawings.vegetables,
  house: drawings.rooms
}

/** Shows [avatar]: a photo, a preset picture, or else the first letter of [name]. */
export function Avatar({avatar, name, size = 40}: {avatar: string; name: string; size?: number}) {
  const style = {width: size, height: size}
  if (avatar.startsWith("data:image/")) return <img className="avatar" src={avatar} alt="" style={style} />
  const preset = presets[avatar.replace(/^preset:/, "")]
  if (avatar.startsWith("preset:") && preset) {
    return (
      <svg className="avatar" viewBox="0 0 32 32" style={{...style, background: preset[0]}} aria-hidden>
        {preset[1]}
      </svg>
    )
  }
  return (
    <span className="avatar initial" style={{...style, fontSize: size * 0.45}} aria-hidden>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  )
}

/** Shows the chosen picture with a button that opens the presets and photo upload. */
export function AvatarPicker({avatar, name, onChange}: {avatar: string; name: string; onChange: (avatar: string) => void}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    setError(null)
  }

  return (
    <div className="avatar-picker">
      <button type="button" className="avatar-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Change picture">
        <Avatar avatar={avatar} name={name} size={56} />
        <span className="link-button small">{open ? "Done" : "Change picture"}</span>
      </button>
      {open && (
        <div className="avatar-choices">
          <label className="avatar-choice upload">
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ""
                if (!file) return
                try {
                  choose(await shrinkPhoto(file))
                } catch {
                  setError("That photo couldn't be opened. Try another.")
                }
              }}
            />
            <span aria-hidden>📷</span>
            <span className="small">Photo</span>
          </label>
          {Object.keys(presets).map((id) => (
            <button
              key={id}
              type="button"
              className={`avatar-choice ${avatar === `preset:${id}` ? "on" : ""}`}
              onClick={() => choose(`preset:${id}`)}
              aria-label={id.replace("-", " ")}
            >
              <Avatar avatar={`preset:${id}`} name={name} size={44} />
            </button>
          ))}
          <button type="button" className={`avatar-choice ${avatar === "" ? "on" : ""}`} onClick={() => choose("")} aria-label="No picture">
            <Avatar avatar="" name={name} size={44} />
          </button>
        </div>
      )}
      {error && <p className="error small">{error}</p>}
    </div>
  )
}

/** Crops [file] to a centered square and shrinks it to a small JPEG data URL (about 10 KB). */
async function shrinkPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 160
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 160, 160)
  return canvas.toDataURL("image/jpeg", 0.8)
}
