import { defineStore } from 'pinia'
import type { ToastMessage, ToastType } from '../types/ui'

type UiState = {
  toasts: ToastMessage[]
}

export const useUiStore = defineStore('ui', {
  state: (): UiState => ({
    toasts: [],
  }),

  actions: {
    notify(type: ToastType, text: string, duration = 2200) {
      const id = Date.now() + Math.floor(Math.random() * 1000)
      this.toasts.push({ id, type, text })

      window.setTimeout(() => {
        this.dismiss(id)
      }, duration)
    },

    dismiss(id: number) {
      this.toasts = this.toasts.filter((item) => item.id !== id)
    },
  },
})
