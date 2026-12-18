import { useCallback, useContext, useEffect, useState } from 'react'
import { api, errMsg } from './api.js'
import { AuthContext, MetaContext } from './context.js'

export const useAuth = () => useContext(AuthContext)
export const useMeta = () => useContext(MetaContext)

/** GET a path. Keeps the previous data on screen while a new request loads. */
export function useFetch(path) {
  const [tick, setTick] = useState(0)
  const [res, setRes] = useState({ key: null, data: null, error: null })
  const key = path ? `${path}#${tick}` : null

  useEffect(() => {
    if (!key) return undefined
    let live = true
    api
      .get(path)
      .then((r) => live && setRes({ key, data: r.data, error: null }))
      .catch((e) => live && setRes({ key, data: null, error: errMsg(e) }))
    return () => {
      live = false
    }
  }, [key, path])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  const current = res.key === key
  return {
    // Route changes can request a different response shape. Keep the new
    // page in its loading state until its own response arrives.
    data: current ? res.data : null,
    error: current ? res.error : null,
    loading: key !== null && !current,
    reload,
  }
}

/** Controlled form state: const [v, set, setAll] = useForm({...}); <input {...bind('name')}/> */
export function useForm(initial) {
  const [values, setValues] = useState(initial)
  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  })
  return {
    values,
    bind,
    set: (name, value) => setValues((v) => ({ ...v, [name]: value })),
    reset: () => setValues(initial),
    setValues,
  }
}

/** Run an async action with busy + error + success state. */
export function useAction() {
  const [state, setState] = useState({ busy: false, error: null, done: null })
  const run = useCallback(async (fn) => {
    setState({ busy: true, error: null, done: null })
    try {
      const out = await fn()
      setState({ busy: false, error: null, done: out ?? true })
      return out ?? true
    } catch (e) {
      setState({ busy: false, error: errMsg(e), done: null })
      return null
    }
  }, [])
  return { ...state, run, clear: () => setState({ busy: false, error: null, done: null }) }
}
