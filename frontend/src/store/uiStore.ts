import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIState {
  darkMode: boolean
  voiceMode: boolean
  dataEntryMode: boolean  // mode saisie extrême (UI épurée)
  toggleDarkMode: () => void
  toggleVoiceMode: () => void
  toggleDataEntryMode: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      darkMode: false,
      voiceMode: false,
      dataEntryMode: false,

      toggleDarkMode: () =>
        set((s) => {
          const next = !s.darkMode
          if (next) document.documentElement.classList.add('dark')
          else document.documentElement.classList.remove('dark')
          return { darkMode: next }
        }),

      toggleVoiceMode: () => set((s) => ({ voiceMode: !s.voiceMode })),
      toggleDataEntryMode: () => set((s) => ({ dataEntryMode: !s.dataEntryMode })),
    }),
    {
      name: 'ui-storage',
      onRehydrateStorage: () => (state) => {
        if (state?.darkMode) document.documentElement.classList.add('dark')
      },
    },
  ),
)
