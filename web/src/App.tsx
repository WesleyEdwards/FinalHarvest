import {Navigate, Route, Routes} from "react-router-dom"
import {useSession} from "./client"
import {GamePage} from "./components/GamePage"
import {HomePage} from "./components/HomePage"
import {LoginPage} from "./components/LoginPage"
import {ProfilePage} from "./components/ProfilePage"

export default function App() {
  const session = useSession()
  if (session.loading) return <div className="splash" aria-busy="true" />

  return (
    <Routes>
      {/* Games open for anyone with the link, signed in or not. */}
      {/* Claude: one route for the game and its score forms, so opening a form doesn't reload the game. */}
      <Route path="/g/:gameId/*" element={<GamePage session={session} />} />
      <Route path="/profile" element={session.user ? <ProfilePage session={session} user={session.user} /> : <Navigate to="/" replace />} />
      <Route path="/" element={session.user ? <HomePage session={session} user={session.user} /> : <LoginPage session={session} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
