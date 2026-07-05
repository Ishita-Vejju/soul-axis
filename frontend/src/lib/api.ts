import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL 
  || 'http://localhost:8000'

const API = axios.create({ baseURL: BASE })

// Auto-attach token to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('sa_token')
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auth
export const register = (d: { password: string, username: string }) => 
  API.post('/register', d)
export const login = (d: { password: string, username: string }) => 
  API.post('/login', d)
export const updateProfile = (d: { username?: string, email?: string, avatar_emoji?: string, current_password?: string, new_password?: string }) =>
  API.patch('/user', d)

// Habits
export const getHabits = () => 
  API.get('/habits')
export const createHabit = (d: { name: string, icon: string, color: string, target_days: number, time_of_day: string }) => 
  API.post('/habits', d)
export const updateHabit = (id: number, d: { name?: string, icon?: string, color?: string, sort_order?: number, time_of_day?: string }) => 
  API.patch(`/habits/${id}`, d)
export const deleteHabit = (id: number) => 
  API.delete(`/habits/${id}`)
export const logHabit = (d: { habit_id: number, completed: boolean, date: string }) => 
  API.post('/habits/log', d)
export const getAnalytics = (id: number) => 
  API.get(`/habits/${id}/analytics`)

// Journal
export const getJournals = () => 
  API.get('/journal')
export const createJournal = (d: { 
  date: string
  title?: string
  content: string
  reflection?: string
  mood_score?: number
  mood_emoji?: string
  stickers?: string
  page_style?: string
}) => 
  API.post('/journal', d)
export const updateJournal = (id: number, d: { 
  title?: string
  content?: string
  reflection?: string
  is_locked?: boolean
  mood_score?: number
  mood_emoji?: string
  stickers?: string
  page_style?: string
}) => 
  API.patch(`/journal/${id}`, d)

// Todos
export const getTodos = () =>
  API.get('/todos')
export const createTodo = (d: { text: string, type: string }) =>
  API.post('/todos', d)
export const updateTodo = (id: number, d: { completed: boolean }) =>
  API.patch(`/todos/${id}`, d)
export const deleteTodo = (id: number) =>
  API.delete(`/todos/${id}`)

// Mood Board
export const logMood = (d: { date: string, mood_score: number, mood_emoji: string }) =>
  API.post('/mood', d)

// Public Stats
export const getPublicStats = () =>
  API.get('/public-stats')

// Dashboard
export const getDashboard = () => 
  API.get('/dashboard')

// Export
export const exportCSV = () =>
  API.get('/export/csv', { responseType: 'blob' })