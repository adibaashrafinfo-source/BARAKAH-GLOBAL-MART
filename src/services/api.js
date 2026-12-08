import { mockApi } from './mockApi'
import { httpApi } from './httpApi'

// VITE_API_URL set  -> LIVE mode (PHP + MySQL on your cPanel hosting)
// VITE_API_URL empty -> DEMO mode (browser-only data, perfect for Vercel preview)
export const isDemo = !import.meta.env.VITE_API_URL
export const api = isDemo ? mockApi : httpApi
export default api
