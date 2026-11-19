import {useState} from "react"
import {Link} from "react-router-dom"
import type {User} from "../api"
import {errorMessage, type Session} from "../client"
import {AvatarPicker} from "./Avatar"

export function ProfilePage({session, user}: {session: Session; user: User}) {
  return (
    <main className="page">
      <header className="top">
        <Link to="/" className="back">
          ← My games
        </Link>
      </header>
      <h1>You</h1>
      <ProfileCard session={session} user={user} />
      <button className="button" onClick={session.signOut}>
        Sign out
      </button>
    </main>
  )
}

function ProfileCard({session, user}: {session: Session; user: User}) {
  const [name, setName] = useState(user.name)
  const [avatar, setAvatar] = useState(user.avatar)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const changed = name.trim() !== user.name || avatar !== user.avatar

  const saveProfile = async () => {
    setError(null)
    try {
      session.setUser(await session.api.user.updateProfile({name: name.trim(), avatar}))
      setSaved(true)
    } catch (e) {
      setError(await errorMessage(e))
    }
  }

  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault()
        void saveProfile()
      }}
    >
      <div className="player-row">
        <AvatarPicker
          avatar={avatar}
          name={name}
          onChange={(next) => {
            setAvatar(next)
            setSaved(false)
          }}
        />
        <label className="field grow">
          <span>Name on score sheets</span>
          <input
            value={name}
            maxLength={40}
            onChange={(e) => {
              setName(e.target.value)
              setSaved(false)
            }}
          />
        </label>
      </div>
      <button className="button" disabled={!name.trim() || !changed}>
        Save
      </button>
      {saved && <p className="muted small">Saved.</p>}
      {error && <p className="error">{error}</p>}
      <p className="muted small">Signed in as {user.email}</p>
    </form>
  )
}
