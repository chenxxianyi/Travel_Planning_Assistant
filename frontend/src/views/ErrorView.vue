<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertTriangle, Home } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()

const code = computed(() => String(route.query.code ?? '500'))
const message = computed(() => String(route.query.message ?? '应用发生了未预期错误。'))

const goHome = async () => {
  await router.push('/')
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-100 px-4">
    <div class="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle class="h-6 w-6" />
      </div>
      <p class="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">错误 {{ code }}</p>
      <h1 class="mt-2 text-xl font-extrabold text-slate-900">页面出现问题</h1>
      <p class="mt-2 text-sm text-slate-600">{{ message }}</p>
      <button
        type="button"
        class="mt-5 inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
        @click="goHome"
      >
        <Home class="h-4 w-4" />
        返回首页
      </button>
    </div>
  </div>
</template>
