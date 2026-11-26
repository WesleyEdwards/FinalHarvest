import {QRCodeSVG} from "qrcode.react"
import {useCallback, useEffect, useState} from "react"
import {Link, Navigate, useLocation, useNavigate, useParams} from "react-router-dom"
import type {GameView, PlayerView, Score, ScoreSheet} from "../api"
import {errorMessage, load, save, type Session} from "../client"
import {categories, emptySheet, places, totalScore} from "../scoring"
import {AllScoresForm} from "./AllScoresForm"
import {Avatar} from "./Avatar"
import {CategoryIcon} from "./CategoryIcon"
import {ScoreForm} from "./ScoreForm"

const GUEST_NAME_KEY = "harvest-name"
const GUEST_AVATAR_KEY = "harvest-avatar"

export function GamePage({session}: {session: Session}) {
  const {api, user} = session
  const params = useParams()
  const gameId = params.gameId!
  const navigate = useNavigate()
  const location = useLocation()
  const gamePath = `/g/${gameId}`
  // Claude: the score form has its own address (/new or /edit/<score>), so the phone's back button closes it.
  const rest = params["*"] ?? ""
  const editing = rest === "new" || rest === "all" ? rest : rest.startsWith("edit/") ? (rest.slice("edit/".length) as Score.ID) : null
  const openForm = (score: "new" | Score.ID) => navigate(score === "new" ? `${gamePath}/new` : `${gamePath}/edit/${score}`)
  // Claude: going back keeps the history tidy; a form opened straight from a link has nothing to go back to.
  const closeForm = () => (location.key === "default" ? navigate(gamePath, {replace: true}) : navigate(-1))
  const keysKey = `harvest-keys-${gameId}`
  // Claude: the edit keys for the scores this device entered, by score id.
  const [keys, setKeys] = useState<Record<string, string>>(() => load(keysKey, {}))
  const [view, setView] = useState<GameView | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setView(await api.game.viewGame({game: gameId, editKeys: Object.values(keys)}))
      setError(null)
    } catch (e) {
      setError(await errorMessage(e))
    }
  }, [api, gameId, keys])

  // Claude: polling keeps every phone current; a game only lives for a few minutes of scoring.
  useEffect(() => {
    void refresh()
    const timer = setInterval(() => document.visibilityState === "visible" && void refresh(), 3000)
    return () => clearInterval(timer)
  }, [refresh])

  if (!view) {
    return (
      <main className="page narrow">
        {error ? (
          <div className="card">
            <p>{error}</p>
            <Link to="/">Go to Final Harvest</Link>
          </div>
        ) : (
          <p className="muted">Loading game…</p>
        )}
      </main>
    )
  }

  const {game, players, complete, isOwner} = view
  const enteredHere = players.filter((p) => keys[p.score]).length
  const missing = game.playerCount - players.length
  const link = `${window.location.origin}/g/${game._id}`

  // Claude: the first score entered on a phone is its owner's own.
  const firstHere = enteredHere === 0

  const add = async (name: string, avatar: string, sheet: ScoreSheet) => {
    await addOne(name, avatar, sheet)
    if (firstHere && !user) {
      save(GUEST_NAME_KEY, name)
      save(GUEST_AVATAR_KEY, avatar)
    }
    closeForm()
  }

  // Claude: merges into the stored keys rather than [keys], which is stale when several scores go in one after another.
  const addOne = async (name: string, avatar: string, sheet: ScoreSheet) => {
    const added = await api.game.addScore({game: game._id, name, avatar, sheet})
    const next = {...load<Record<string, string>>(keysKey, {}), [added.score]: added.editKey}
    save(keysKey, next)
    setKeys(next)
  }

  const edit = async (score: Score.ID, name: string, avatar: string, sheet: ScoreSheet) => {
    await api.game.editScore({score, editKey: keys[score] ?? null, name, avatar, sheet})
    await refresh()
    closeForm()
  }

  const remove = async (score: Score.ID) => {
    if (!confirm("Remove this score? Its player can enter it again.")) return
    await api.game.removeScore(score)
    await refresh()
    closeForm()
  }

  const backToGame = (
    <header className="top">
      <button className="link-button back" onClick={closeForm}>
        ← Back to the game
      </button>
    </header>
  )

  if (editing === "new") {
    return (
      <main className="page">
        {backToGame}
        <ScoreForm
          title={firstHere ? "Your score" : "Add a player's score"}
          initialName={firstHere ? (user?.name ?? load(GUEST_NAME_KEY, "")) : ""}
          initialAvatar={firstHere ? (user?.avatar ?? load(GUEST_AVATAR_KEY, "")) : ""}
          initialSheet={emptySheet}
          submitLabel="Submit score"
          onSubmit={add}
          onCancel={closeForm}
        />
      </main>
    )
  }
  if (editing === "all") {
    return (
      <main className="page">
        {backToGame}
        <AllScoresForm
          playerCount={missing}
          firstName={firstHere ? (user?.name ?? load(GUEST_NAME_KEY, "")) : ""}
          onSubmitOne={(name, sheet) => addOne(name, "", sheet)}
          onDone={closeForm}
          onCancel={closeForm}
        />
      </main>
    )
  }
  const editingPlayer = players.find((p) => p.score === editing)
  if (editing && !editingPlayer?.sheet) return <Navigate to={gamePath} replace />
  if (editingPlayer?.sheet) {
    return (
      <main className="page">
        {backToGame}
        <ScoreForm
          title={`Edit ${editingPlayer.name}'s score`}
          initialName={editingPlayer.name}
          initialAvatar={editingPlayer.avatar}
          initialSheet={editingPlayer.sheet}
          submitLabel="Save"
          onSubmit={(name, avatar, sheet) => edit(editingPlayer.score, name, avatar, sheet)}
          onCancel={closeForm}
          onRemove={isOwner ? () => remove(editingPlayer.score) : undefined}
        />
      </main>
    )
  }

  return (
    <main className="page">
      <header className="top">
        {/* Claude: guests have no games of their own, so only signed-in people get a way back. */}
        {user ? (
          <Link to="/" className="back">
            ← My games
          </Link>
        ) : (
          <span className="brand">
            <img src="/icon.svg" alt="" width={28} height={28} /> Final Harvest
          </span>
        )}
      </header>
      <h1 className="game-title">
        Agricola · {new Date(game.createdAt).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"})}
      </h1>

      {error && <p className="error">{error}</p>}

      {complete ? (
        <Results players={players} onEdit={openForm} />
      ) : (
        <>
          {isOwner && (
            <section className="card invite">
              <QRCodeSVG value={link} size={208} marginSize={2} title="Link to this game" />
              <p>Players scan this to enter their scores.</p>
              {["localhost", "127.0.0.1"].includes(window.location.hostname) && (
                <p className="error small">Phones can't open localhost. Open this page at your computer's network address (like 192.168.1.20) to share it.</p>
              )}
              <a href={link} className="small link">
                {link}
              </a>
              <ShareButton link={link} />
            </section>
          )}

          <section className="card">
            <h2>
              {players.length} of {game.playerCount} scores in
            </h2>
            <ul className="players">
              {players.map((p) => (
                <li key={p.score}>
                  <span className="avatar-with-check">
                    <Avatar avatar={p.avatar} name={p.name} size={36} />
                    <span className="check" aria-hidden>
                      ✓
                    </span>
                  </span>
                  <span className="grow">{p.name}</span>
                  {p.sheet && <span className="muted">{totalScore(p.sheet)}</span>}
                  {p.canEdit && (
                    <button className="link-button" onClick={() => openForm(p.score)}>
                      Edit
                    </button>
                  )}
                </li>
              ))}
              {Array.from({length: game.playerCount - players.length}, (_, i) => (
                <li key={`waiting-${i}`} className="muted">
                  <span className="avatar waiting" aria-hidden />
                  Waiting…
                </li>
              ))}
            </ul>
            {firstHere ? (
              <>
                <button className="button primary" onClick={() => openForm("new")}>
                  Enter my score
                </button>
                <p className="muted small">Scores stay hidden until all {game.playerCount} are in, then everyone sees the results.</p>
              </>
            ) : (
              <>
                <p className="note">Your score is in. The results will show up here on their own once everyone's done.</p>
                <button className="button" onClick={() => openForm("new")}>
                  Enter a score for someone else
                </button>
                <p className="muted small">For a player who doesn't have their phone.</p>
              </>
            )}
            {missing >= 2 && (
              <button className="button" onClick={() => navigate(`${gamePath}/all`)}>
                Enter all {missing} scores on this phone
              </button>
            )}
          </section>
        </>
      )}

      {isOwner && <OwnerControls view={view} refresh={refresh} onDeleted={() => navigate("/")} session={session} link={link} />}

      {!user && (
        <p className="muted small center">
          Want to keep a record of your own games? <Link to="/">Use Final Harvest</Link>
        </p>
      )}
    </main>
  )
}

function Results({players, onEdit}: {players: PlayerView[]; onEdit: (score: Score.ID) => void}) {
  const [open, setOpen] = useState<Score.ID | null>(null)
  const totals = players.map((p) => totalScore(p.sheet!))
  const place = places(totals)
  const ranked = players.map((p, i) => ({player: p, total: totals[i], place: place[i]})).sort((a, b) => a.place - b.place)
  const winners = ranked.filter((r) => r.place === 1)

  return (
    <section className="card">
      <h2 className="results-title">{winners.length > 1 ? `Tie: ${winners.map((w) => w.player.name).join(" & ")}` : `${winners[0].player.name} wins!`}</h2>
      <p className="muted small">Tap a player to see their farm.</p>
      <ol className="results">
        {ranked.map(({player, total, place}) => (
          <li key={player.score} className={place === 1 ? "winner" : ""}>
            <button className="result-row" onClick={() => setOpen(open === player.score ? null : player.score)} aria-expanded={open === player.score}>
              <span className="place">{place}</span>
              <Avatar avatar={player.avatar} name={player.name} size={44} />
              <span className="grow">{player.name}</span>
              <strong>{total}</strong>
            </button>
            {open === player.score && (
              <div className="breakdown">
                <table>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.key}>
                        <td className="icon-cell">
                          <CategoryIcon category={c.key} house={player.sheet!.house} size={24} />
                        </td>
                        <td>{c.label}</td>
                        <td className="muted">
                          {player.sheet![c.key]}
                          {c.key === "rooms" && ` ${player.sheet!.house.toLowerCase()}`}
                        </td>
                        <td className="num">{c.points(player.sheet!)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {player.canEdit && (
                  <button className="link-button" onClick={() => onEdit(player.score)}>
                    Edit {player.name}'s score
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

function OwnerControls({view, refresh, onDeleted, session, link}: {view: GameView; refresh: () => Promise<void>; onDeleted: () => void; session: Session; link: string}) {
  const {game, players} = view
  const {api} = session

  const setCount = async (playerCount: number) => {
    try {
      await api.game.setPlayerCount({game: game._id, playerCount})
      await refresh()
    } catch (e) {
      alert(await errorMessage(e))
    }
  }

  const deleteGame = async () => {
    if (!confirm("Delete this game and all its scores?")) return
    try {
      await api.game.deleteGame(game._id)
      onDeleted()
    } catch (e) {
      alert(await errorMessage(e))
    }
  }

  return (
    <section className="card owner">
      <h2>Game settings</h2>
      <div className="row spread">
        <span>Number of players</span>
        <div className="stepper">
          <button aria-label="Fewer players" onClick={() => setCount(game.playerCount - 1)} disabled={game.playerCount <= Math.max(1, players.length)}>
            −
          </button>
          <span className="count">{game.playerCount}</span>
          <button aria-label="More players" onClick={() => setCount(game.playerCount + 1)} disabled={game.playerCount >= 6}>
            +
          </button>
        </div>
      </div>
      {view.complete && <ShareButton link={link} />}
      <button className="link-button danger" onClick={deleteGame}>
        Delete game
      </button>
    </section>
  )
}

function ShareButton({link}: {link: string}) {
  const [copied, setCopied] = useState(false)
  // Claude: both need https (or localhost), so a phone-tested dev server has neither.
  if (!navigator.share && !navigator.clipboard) return null
  const share = async () => {
    if (navigator.share) {
      await navigator.share({title: "Final Harvest", url: link}).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }
  return (
    <button className="button" onClick={share}>
      {copied ? "Link copied" : "Share link"}
    </button>
  )
}
