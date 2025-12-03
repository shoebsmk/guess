import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { apiBase } from '../lib/config'

interface User {
  id: string
  email: string
  username: string
  role: string
  total_points?: number
  current_streak?: number
  longest_streak?: number
  created_at?: string
}

interface AuthState {
  user: User | null
  token: string | null
  refreshToken: string | null
  isLoading: boolean
  error: string | null
  
  // Actions
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, username: string) => Promise<void>
  logout: () => void
  refreshAccessToken: () => Promise<void>
  clearError: () => void
  setLoading: (loading: boolean) => void
}

const API_BASE_URL = apiBase()

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null })
        
        try {
          const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          })

          const raw = await response.text()
          const ct = response.headers.get('content-type') || ''
          const data = ct.includes('application/json') && raw ? JSON.parse(raw) : {}

          if (!response.ok) {
            throw new Error(data.error || `Login failed (${response.status} ${response.statusText})`)
          }

          set({
            user: data.user,
            token: data.token,
            refreshToken: data.refreshToken,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Login failed',
            isLoading: false,
          })
          throw error
        }
      },

      register: async (email: string, password: string, username: string) => {
        set({ isLoading: true, error: null })
        
        try {
          const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password, username }),
          })

          const raw = await response.text()
          const ct = response.headers.get('content-type') || ''
          const data = ct.includes('application/json') && raw ? JSON.parse(raw) : {}

          if (!response.ok) {
            throw new Error(data.error || `Registration failed (${response.status} ${response.statusText})`)
          }

          set({
            user: data.user,
            token: data.token,
            refreshToken: data.refreshToken,
            isLoading: false,
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Registration failed',
            isLoading: false,
          })
          throw error
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          error: null,
        })
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get()
        
        if (!refreshToken) {
          throw new Error('No refresh token available')
        }

        try {
          const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refreshToken }),
          })

          const raw = await response.text()
          const ct = response.headers.get('content-type') || ''
          const data = ct.includes('application/json') && raw ? JSON.parse(raw) : {}

          if (!response.ok) {
            throw new Error(data.error || `Token refresh failed (${response.status} ${response.statusText})`)
          }

          set({
            token: data.token,
            refreshToken: data.refreshToken,
          })
        } catch (error) {
          // If refresh fails, logout the user
          set({
            user: null,
            token: null,
            refreshToken: null,
          })
          throw error
        }
      },

      clearError: () => {
        set({ error: null })
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
      }),
    }
  )
)
