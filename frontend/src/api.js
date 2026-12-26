const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

export const API_BASE = rawApiUrl

export function apiUrl(path) {
  if (!API_BASE) {
    throw new Error('Backend URL (VITE_API_URL) is not configured. Add it in Vercel and redeploy.')
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${normalizedPath}`
}
