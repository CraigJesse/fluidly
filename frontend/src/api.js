import axios from 'axios'

// In dev, Vite proxies /api to the PHP server. Set VITE_API_URL to call a backend elsewhere.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
})

export function errMsg(e) {
  if (e?.response?.data?.error) return e.response.data.error
  if (e?.response) return `The server answered with an error (${e.response.status}).`
  return 'Cannot reach the server. Check the API URL and make sure the backend is running.'
}
