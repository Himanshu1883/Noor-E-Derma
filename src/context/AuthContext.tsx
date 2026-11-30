"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AUTH_FLASH_COOKIE, AUTH_FLASH_SIGNED_IN } from "@/lib/auth/flash"
import type { PublicUser } from "@/lib/auth/types"
import { api } from "@/lib/client"

function consumeSignedInFlash() {
  if (typeof document === "undefined") return false
  let hit = false
  const cookie = document.cookie.split("; ").find((row) => row.startsWith(`${AUTH_FLASH_COOKIE}=`))
  if (cookie?.split("=")[1] === AUTH_FLASH_SIGNED_IN) {
    document.cookie = `${AUTH_FLASH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
    hit = true
  }
  const url = new URL(window.location.href)
  if (url.searchParams.get("signed_in") === "1") {
    url.searchParams.delete("signed_in")
    window.history.replaceState(null, "", url.pathname + url.search + url.hash)
    hit = true
  }
  return hit
}

const USER_KEY = "nd_user"

type AuthValue = {
  user: PublicUser | null
  loading: boolean
  refresh: () => Promise<void>
  applyUser: (user: PublicUser | null) => void
  logout: (opts?: { silent?: boolean }) => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

function readCachedUser(): PublicUser | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as PublicUser) : null
  } catch {
    return null
  }
}

function writeCachedUser(user: PublicUser | null) {
  try {
    if (user) sessionStorage.setItem(USER_KEY, JSON.stringify(user))
    else sessionStorage.removeItem(USER_KEY)
  } catch {
    /* quota / private mode */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)

  const persist = useCallback((next: PublicUser | null) => {
    setUser(next)
    setLoading(false)
    writeCachedUser(next)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: PublicUser | null }>("/api/auth/me")
      persist(data.user)
    } catch {
      setLoading(false)
    }
  }, [persist])

  useEffect(() => {
    if (consumeSignedInFlash()) {
      toast.success("Signed in successfully", { id: "auth-signed-in", duration: 5000 })
    }
    const cached = readCachedUser()
    if (cached) persist(cached)
    void refresh()
    const onFocus = () => void refresh()
    const onVisible = () => {
      if (document.visibilityState === "visible") onFocus()
    }
    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [persist, refresh])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refresh,
        applyUser: persist,
        logout: async (opts) => {
          if (!opts?.silent) {
            toast.success("Signed out", { id: "auth-signed-out", duration: 4000 })
          }
          try {
            sessionStorage.setItem("nd_signout", "1")
          } catch {
            /* private mode */
          }
          try {
            await api("/api/auth/logout", { method: "POST" })
          } catch {
            /* still clear the local session */
          }
          persist(null)
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
