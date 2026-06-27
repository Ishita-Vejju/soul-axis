import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL 
  || 'http://localhost:8000'

const API = axios.create({ baseURL: BASE })

// Auto-attach token to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('sa_token')
  if (token) config.headers.Authorization = 
    `Bearer ${token}`
  return config
})

// Auth
export const register = (d: any) => 
  API.post('/register', d)
export const login = (d: any) => 
  API.post('/login', d)

// Habits
export const getHabits = () => 
  API.get('/habits')
export const createHabit = (d: any) => 
  API.post('/habits', d)
export const updateHabit = (id: number, d: any) => 
  API.patch(`/habits/${id}`, d)
export const deleteHabit = (id: number) => 
  API.delete(`/habits/${id}`)
export const logHabit = (d: any) => 
  API.post('/habits/log', d)
export const getAnalytics = (id: number) => 
  API.get(`/habits/${id}/analytics`)

// Journal
export const getJournals = () => 
  API.get('/journal')
export const createJournal = (d: any) => 
  API.post('/journal', d)
export const updateJournal = (id: number, d: any) => 
  API.patch(`/journal/${id}`, d)

// Dashboard
export const getDashboard = () => 
  API.get('/dashboard')

// Export
export const exportCSV = () =>
  API.get('/export/csv', { responseType: 'blob' })