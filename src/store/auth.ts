import { create } from 'zustand'
import { subscribe } from '../lib/bus'
import { authService } from '../services'
import type { User } from '../services/types'

interface AuthState {
  me: User | null
  ready: boolean
  load: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  me: null,
  ready: false,
  load: async () => {
    const me = await authService.current()
    set({ me, ready: true })
  },
}))

// Keep `me` fresh after follow/profile edits.
subscribe(['auth', 'users'], () => void useAuth.getState().load())

/** Current user; only use inside authenticated routes. */
export const useMe = () => useAuth((s) => s.me) as User
