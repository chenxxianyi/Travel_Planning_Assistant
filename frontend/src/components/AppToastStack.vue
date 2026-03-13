<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { AlertCircle, CheckCircle2, Info } from 'lucide-vue-next'
import { useUiStore } from '../stores/ui'

const uiStore = useUiStore()
const { toasts } = storeToRefs(uiStore)

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const classMap = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
}
</script>

<template>
  <div class="pointer-events-none absolute left-0 right-0 top-3 z-[60] flex flex-col items-center gap-2 px-4">
    <TransitionGroup name="toast" tag="div" class="w-full space-y-2">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm"
        :class="classMap[toast.type]"
      >
        <component :is="iconMap[toast.type]" class="h-4 w-4 shrink-0" />
        <span>{{ toast.text }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.24s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
</style>
