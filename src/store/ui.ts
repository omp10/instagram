import { create } from 'zustand'

export type Panel = 'search' | 'notifications' | null

interface UIState {
  panel: Panel
  createOpen: boolean
  /** Share sheet for a post id */
  shareFor: string | null
  toast: { id: number; text: string } | null
  setPanel: (p: Panel) => void
  togglePanel: (p: Exclude<Panel, null>) => void
  setCreateOpen: (o: boolean) => void
  setShareFor: (id: string | null) => void
  showToast: (text: string) => void
}

export const useUI = create<UIState>((set, get) => ({
  panel: null,
  createOpen: false,
  shareFor: null,
  toast: null,
  setPanel: (panel) => set({ panel }),
  togglePanel: (p) => set({ panel: get().panel === p ? null : p }),
  setCreateOpen: (createOpen) => set({ createOpen, panel: null }),
  setShareFor: (shareFor) => set({ shareFor }),
  showToast: (text) => {
    const id = Date.now()
    set({ toast: { id, text } })
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null })
    }, 2600)
  },
}))
