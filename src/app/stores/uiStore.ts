import { create } from 'zustand'

/**
 * Cross-cutting UI state entry point.
 * - Modals: tracked here (one active modal id at a time).
 * - Theme: lives in useThemeStore (Dexie-persisted) — re-exported below.
 * - Toasts: live in the ToastProvider context (useToast) — re-exported below.
 */
interface UiState {
  activeModal: string | null
  openModal: (id: string) => void
  closeModal: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  activeModal: null,
  openModal: (id) => set({ activeModal: id }),
  closeModal: () => set({ activeModal: null }),
}))

export { useThemeStore } from '@/app/theme'
export { useToast } from '@/components/toastContext'
