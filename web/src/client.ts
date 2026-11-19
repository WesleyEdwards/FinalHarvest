import type {Fetcher} from "@lightningkite/lightning-server-simplified"
import {useEffect, useMemo, useState} from "react"
import {type Api, LiveApi, type User} from "./api"

/** Where the server is: the dev server proxies /api to a local one, and a built app talks to the deployed one. */
const BACKEND_URL: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "/api" : "https://api.finalharvest.a.wesleyedwards.xyz")

const SESSION_KEY = "harvest-session"

/** Calls the server. A response with an error status is thrown as the Response itself. */
function createFetcher(headers: () => Promise<Record<string, string>> | Record<string, string>): Fetcher {
  return async function <Body, T>(path: string, method: string, body: Body): Promise<T> {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: {...(await headers()), "Content-Type": "application/json", Accept: "application/json"},
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    if (!response.ok) throw response
    // Claude: endpoints returning nothing send no Content-Type, and reading their body can hang.
    if (!response.headers.get("Content-Type")) return undefined as T
    return (await response.json()) as T
  }
}

/** Returns a readable message for something an API call threw. */
export async function errorMessage(e: unknown): Promise<string> {
  if (e instanceof Response) {
    try {
      const body = await e.clone().json()
      if (body?.message) return String(body.message)
    } catch {
      // Not JSON.
    }
    return e.status === 403 ? "That isn't allowed." : `The server answered ${e.status}.`
  }
  if (e instanceof TypeError) return "Couldn't reach the server. Check your connection."
  return e instanceof Error ? e.message : String(e)
}

/** Reads [key] from localStorage, or returns [fallback] when it's missing, unreadable or storage is blocked. */
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    if (value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private mode or full storage: this device just won't remember it.
  }
}

/** Returns a function giving a current access token. The session token lasts forever; access tokens a few minutes. */
function accessTokens(sessionToken: string, onRejected: () => void) {
  const api = new LiveApi(createFetcher(() => ({})))
  let token = ""
  let fetchedAt = 0
  let pending: Promise<string> | null = null
  return () => {
    if (pending) return pending
    if (token && Date.now() - fetchedAt < 3 * 60 * 1000) return Promise.resolve(token)
    pending = api.userAuth
      .getTokenSimple(sessionToken)
      .then((t) => {
        token = t
        fetchedAt = Date.now()
        return t
      })
      .catch((e) => {
        if (e instanceof Response && (e.status === 401 || e.status === 403)) onRejected()
        throw e
      })
      .finally(() => {
        pending = null
      })
    return pending
  }
}

export type Session = {
  api: Api
  /** Null while loading or when signed out. */
  user: User | null
  loading: boolean
  signIn: (sessionToken: string) => void
  signOut: () => void
  setUser: (user: User) => void
}

export function useSession(): Session {
  const [sessionToken, setSessionToken] = useState<string>(() => load(SESSION_KEY, ""))
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!sessionToken)

  const signIn = (token: string) => {
    save(SESSION_KEY, token)
    setLoading(true)
    setSessionToken(token)
  }
  const signOut = () => {
    save(SESSION_KEY, undefined)
    setUser(null)
    setSessionToken("")
  }

  const api = useMemo(() => {
    if (!sessionToken) return new LiveApi(createFetcher(() => ({})))
    const accessToken = accessTokens(sessionToken, signOut)
    return new LiveApi(createFetcher(async () => ({Authorization: `Bearer ${await accessToken()}`})))
  }, [sessionToken])

  useEffect(() => {
    if (!sessionToken) return
    let cancelled = false
    api.userAuth
      .getSelf()
      .then((u) => !cancelled && setUser(u))
      .catch((e) => {
        if (!cancelled && e instanceof Response && (e.status === 401 || e.status === 403)) signOut()
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [api])

  return {api, user, loading, signIn, signOut, setUser}
}
