import {useState} from "react"
import {errorMessage, type Session} from "../client"

export function LoginPage({session}: {session: Session}) {
  const {api} = session
  const [email, setEmail] = useState("")
  const [key, setKey] = useState<string | null>(null)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sendCode = async () => {
    setBusy(true)
    setError(null)
    try {
      setKey(await api.userAuth.beginEmailOwnershipProof(email.trim()))
    } catch (e) {
      setError(await errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const verify = async () => {
    if (!key) return
    setBusy(true)
    setError(null)
    try {
      const proof = await api.userAuth.proveEmailOwnership({key, password: code.trim()})
      const result = await api.userAuth.logIn([proof])
      if (!result.session) throw new Error("The server didn't start a session.")
      session.signIn(result.session)
    } catch (e) {
      setError(e instanceof Response && e.status === 400 ? "That code didn't work. Check it and try again." : await errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <main className="page narrow">
      <form
        className="card login"
        onSubmit={(e) => {
          e.preventDefault()
          void (key ? verify() : sendCode())
        }}
      >
        <img src="/icon.svg" alt="" width={56} height={56} />
        <h1>Final Harvest</h1>
        <p className="muted">Score your Agricola game together. Start a game, everyone scans the code and enters their farm, and the results show up on every phone.</p>
        {!key ? (
          <>
            <label className="field">
              <span>Sign in or sign up with your email</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </label>
            <button className="button primary" disabled={busy || !email.trim()}>
              {busy ? "Sending…" : "Email me a code"}
            </button>
          </>
        ) : (
          <>
            <label className="field">
              <span>Enter the code sent to {email.trim()}</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                autoFocus
              />
            </label>
            <button className="button primary" disabled={busy || !code.trim()}>
              {busy ? "Checking…" : "Sign in"}
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setKey(null)
                setCode("")
                setError(null)
              }}
            >
              Use a different email
            </button>
          </>
        )}
        {error && <p className="error">{error}</p>}
        <p className="muted small">Only the person starting a game needs an account. Other players just scan its code.</p>
      </form>
    </main>
  )
}
