import type {ReactNode} from "react"
import type {HouseType} from "../api"
import type {CountKey} from "../scoring"

const houseColors: Record<HouseType, string> = {Wood: "#b5803e", Clay: "#c8643c", Stone: "#9b9b96"}

/** Returns a small picture of the score pad row for [category], so players can find rows without reading. */
export function CategoryIcon({category, house, size = 40}: {category: CountKey; house: HouseType; size?: number}) {
  const [background, drawing] = categoryDrawings(house)[category]
  return (
    <svg className="category-icon" width={size} height={size} viewBox="0 0 32 32" aria-hidden style={{background}}>
      {drawing}
    </svg>
  )
}

const ink = "#3a2f25"

/** Returns each category's tile color and drawing, on a 32 by 32 canvas. */
export function categoryDrawings(house: HouseType): Record<CountKey, [string, ReactNode]> {
  return {
    fields: [
      "#e9d3ad",
      <>
        <rect x="5" y="6" width="22" height="20" rx="2" fill="#9a6633" />
        {[10, 15, 20].map((y) => (
          <path key={y} d={`M7 ${y + 0.5}h18`} stroke="#6e4520" strokeWidth="2.2" strokeLinecap="round" />
        ))}
      </>
    ],
    pastures: [
      "#dcebc0",
      <>
        <rect x="4" y="12" width="24" height="15" rx="2" fill="#86b04a" />
        {[6, 16, 26].map((x) => (
          <rect key={x} x={x - 1.2} y="8" width="2.4" height="17" rx="1" fill="#8b5a2b" />
        ))}
        <path d="M5 12h22M5 18h22" stroke="#8b5a2b" strokeWidth="2" />
      </>
    ],
    grain: [
      "#f6e7b8",
      <>
        <path d="M16 28V9" stroke="#b08a2e" strokeWidth="1.8" strokeLinecap="round" />
        {[11, 16, 21].map((y) => (
          <g key={y} fill="#e0a92e">
            <ellipse cx="12.5" cy={y} rx="2.4" ry="4" transform={`rotate(-30 12.5 ${y})`} />
            <ellipse cx="19.5" cy={y} rx="2.4" ry="4" transform={`rotate(30 19.5 ${y})`} />
          </g>
        ))}
        <ellipse cx="16" cy="6.5" rx="2.2" ry="3.6" fill="#e0a92e" />
      </>
    ],
    vegetables: [
      "#f8dcc0",
      <>
        <ellipse cx="11.5" cy="19" rx="6" ry="7.5" fill="#e07b24" />
        <ellipse cx="20.5" cy="19" rx="6" ry="7.5" fill="#e07b24" />
        <ellipse cx="16" cy="19" rx="5.5" ry="8" fill="#f0913a" />
        <path d="M16 11.5c0-3 1-5 3.5-6" stroke="#4f7a28" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </>
    ],
    sheep: [
      "#e3e8ef",
      <>
        <path d="M10 22v5M14 23v4M19 23v4M23 22v5" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        <g fill="#fff" stroke="#9aa3ad" strokeWidth="1">
          <circle cx="10" cy="16" r="5" />
          <circle cx="16" cy="13" r="5.5" />
          <circle cx="21" cy="16" r="5" />
          <circle cx="13" cy="20" r="5" />
          <circle cx="19" cy="20" r="5" />
        </g>
        <ellipse cx="26" cy="14" rx="3.2" ry="3.8" fill={ink} />
      </>
    ],
    boar: [
      "#e6ddd6",
      <>
        <path d="M9 21v5M13 22v4M19 22v4M23 21v5" stroke="#2b2320" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="15" cy="17" rx="10" ry="6.5" fill="#3d302a" />
        <path d="M7 11l3 1.5M11 10l2 2M15 9.5l1 2.5" stroke="#3d302a" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M22 13l5 3v4l-5 2z" fill="#3d302a" />
        <rect x="26" y="15.5" width="3" height="4" rx="1.2" fill="#c98f86" />
        <path d="M25 20.5c1 1.5 2.5 1.5 3 0" stroke="#f4eee6" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M21 12l1.5-3 1.5 3.5z" fill="#3d302a" />
      </>
    ],
    cattle: [
      "#efe0cf",
      <>
        <path d="M8 22v5M12 22v5M18 22v5M22 22v5" stroke="#5a3418" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="5" y="12" width="20" height="11" rx="4" fill="#8b5a2b" />
        <ellipse cx="11" cy="16" rx="3" ry="2.4" fill="#f4eee6" />
        <ellipse cx="18" cy="19.5" rx="2.4" ry="1.8" fill="#f4eee6" />
        <rect x="21" y="9" width="8" height="10" rx="3" fill="#7a4a22" />
        <rect x="22.5" y="15" width="5" height="4" rx="1.6" fill="#d9a88f" />
        <path d="M22 9.5c-1.5-1-2-2.5-1.5-4M28 9.5c1.5-1 2-2.5 1.5-4" stroke="#f1e3c6" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </>
    ],
    unusedSpaces: [
      "#ece7dc",
      <>
        <rect x="6" y="6" width="20" height="20" rx="3" fill="none" stroke="#a79b84" strokeWidth="2" strokeDasharray="4 3" />
        <path d="M12 16h8" stroke="#b03a2e" strokeWidth="2.4" strokeLinecap="round" />
      </>
    ],
    fencedStables: [
      "#dcebc0",
      <>
        <path d="M8 18l8-7 8 7v8H8z" fill="#a8502e" />
        <rect x="13.5" y="19" width="5" height="7" fill="#6e2f1a" />
        <path d="M4 22h24M4 26.5h24" stroke="#8b5a2b" strokeWidth="1.8" />
        {[5, 11, 21, 27].map((x) => (
          <rect key={x} x={x - 1} y="19" width="2" height="9" rx="0.8" fill="#8b5a2b" />
        ))}
      </>
    ],
    rooms: [
      "#efe6d6",
      <>
        <path d="M5 15L16 6l11 9" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
        <path d="M8 14l8-6.5 8 6.5v12H8z" fill={houseColors[house]} />
        {house === "Stone" && <path d="M8 18h16M8 22h16M12 14v4M20 14v4M16 18v4M12 22v4M20 22v4" stroke="#7b7b76" strokeWidth="1" />}
        {house === "Clay" && <path d="M8 18h16M8 22h16" stroke="#a24e2d" strokeWidth="1" />}
        {house === "Wood" && <path d="M12 12v14M16 9v17M20 12v14" stroke="#8e6026" strokeWidth="1" />}
        <rect x="13.5" y="19" width="5" height="7" rx="1" fill={ink} />
      </>
    ],
    familyMembers: [
      "#dbe6f2",
      <>
        <circle cx="16" cy="9" r="4.5" fill="#3f6fb5" />
        <path d="M16 14c-6 0-9 3-9 6l3 1-2 6h16l-2-6 3-1c0-3-3-6-9-6z" fill="#3f6fb5" />
      </>
    ],
    beggingCards: [
      "#f2dcd8",
      <>
        <rect x="8" y="5" width="16" height="22" rx="2.5" fill="#fff" stroke="#b03a2e" strokeWidth="1.6" />
        <text x="16" y="20.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#b03a2e" fontFamily="system-ui, sans-serif">
          −3
        </text>
      </>
    ],
    cardPoints: [
      "#f3e6c7",
      <>
        <rect x="5" y="8" width="14" height="19" rx="2" fill="#4e8a3a" transform="rotate(-10 12 17)" />
        <rect x="13" y="6" width="14" height="19" rx="2" fill="#e0a92e" transform="rotate(8 20 15)" />
        <circle cx="20" cy="13" r="3" fill="#fff" opacity="0.8" transform="rotate(8 20 15)" />
      </>
    ],
    bonusPoints: [
      "#f6e7b8",
      <path d="M16 4.5l3.4 7 7.6 1-5.5 5.3 1.4 7.6L16 21.8l-6.9 3.6 1.4-7.6L5 12.5l7.6-1z" fill="#e0a92e" stroke="#b5841c" strokeWidth="1" strokeLinejoin="round" />
    ]
  }
}
