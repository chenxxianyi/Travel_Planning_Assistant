export type ToastType = 'success' | 'error' | 'info'

export type ToastMessage = {
  id: number
  type: ToastType
  text: string
}
