import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { AuthContext, MetaContext } from './context.js'

export default function Providers({ children }) {
  const [user, setUser] = useState(undefined) // undefined = still checking the session
  const [meta, setMeta] = useState(null)

  useEffect(() => {
    api
      .get('/auth/me')
      .then((r) => setUser(r.data.user))
      .catch(() => setUser(null))
    api
      .get('/meta')
      .then((r) => setMeta(r.data))
      .catch(() => setMeta({ blood_types: [], tiers: [], rules: {} }))
  }, [])

  const auth = useMemo(
    () => ({
      user,
      async login(email, password, role) {
        const r = await api.post('/auth/login', { email, password, role })
        setUser(r.data.user)
        return r.data.user
      },
      async logout() {
        await api.post('/auth/logout')
        setUser(null)
      },
      async switchRole(role) {
        const r = await api.post('/auth/role', { role })
        setUser(r.data.user)
        return r.data.user
      },
    }),
    [user],
  )

  return (
    <AuthContext.Provider value={auth}>
      <MetaContext.Provider value={meta}>{children}</MetaContext.Provider>
    </AuthContext.Provider>
  )
}
