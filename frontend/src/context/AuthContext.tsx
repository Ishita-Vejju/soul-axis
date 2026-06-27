import { createContext, useContext, 
  useState } from 'react'
import type { ReactNode } from 'react'

interface User {
  id: number
  username: string
  email: string
  avatar_emoji: string
}

interface AuthCtx {
  user: User | null
  token: string | null
  setAuth: (user: User, token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthCtx>({} as AuthCtx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const u = localStorage.getItem('sa_user')
    return u ? JSON.parse(u) : null
  })
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem('sa_token')
  )

  const setAuth = (u: User, t: string) => {
    setUser(u); setToken(t)
    localStorage.setItem('sa_user', JSON.stringify(u))
    localStorage.setItem('sa_token', t)
  }

  const logout = () => {
    setUser(null); setToken(null)
    localStorage.removeItem('sa_user')
    localStorage.removeItem('sa_token')
  }

  return (
    <AuthContext.Provider value={{user,token,setAuth,logout}}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
