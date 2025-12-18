import { create } from 'zustand'

interface AppState {
  sidebarCollapsed: boolean
  currentEnvironment: string | null
  setSidebarCollapsed: (collapsed: boolean) => void
  setCurrentEnvironment: (env: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  currentEnvironment: null,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setCurrentEnvironment: (env) => set({ currentEnvironment: env }),
}))
