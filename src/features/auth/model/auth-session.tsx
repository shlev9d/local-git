import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@shared/api/supabase'

type AuthSessionValue = {
  session: Session | null
  user: User | null
  /** false, пока не прочитали первую сессию */
  ready: boolean
}

const AuthSessionContext = createContext<AuthSessionValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let mounted = true

    void (async () => {
      const { data: sessionData } = await supabase.auth.getSession()
      if (!mounted) return

      // getSession только читает localStorage — JWT живёт после удаления user в Dashboard.
      // getUser бьёт в Auth API и отсекает мёртвые сессии.
      if (sessionData.session) {
        const { data: userData, error } = await supabase.auth.getUser()
        if (!mounted) return
        if (error || !userData.user) {
          await supabase.auth.signOut()
          if (!mounted) return
          setSession(null)
          setReady(true)
          return
        }
      }

      setSession(sessionData.session)
      setReady(true)
    })()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setReady(true)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <AuthSessionContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        ready,
      }}
    >
      {children}
    </AuthSessionContext.Provider>
  )
}

export function useAuthSession(): AuthSessionValue {
  const value = useContext(AuthSessionContext)
  if (!value) {
    throw new Error('useAuthSession must be used within AuthProvider')
  }
  return value
}
