import axios from 'axios'

// Set VITE_API_URL when the PHP API is hosted on a separate origin. Locally,
// Vite proxies /api to the PHP development server.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
})

export function errMsg(e) {
  if (e?.response?.data?.error) return e.response.data.error
  if (e?.response) return `The server answered with an error (${e.response.status}).`
  return 'Cannot reach the server. Check that the PHP API server is running.'
}
