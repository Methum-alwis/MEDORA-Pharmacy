import axios from 'axios'

/**
 * Axios instance pre-configured with the backend base URL.
 * Attach JWT token to every request here once auth is implemented.
 */
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor — add Authorization header when token is available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
