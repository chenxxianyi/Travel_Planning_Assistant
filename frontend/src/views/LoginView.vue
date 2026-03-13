<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useTravelStore } from '../stores/travel'
import { useUiStore } from '../stores/ui'

type AuthMode = 'login' | 'register'

const authStore = useAuthStore()
const travelStore = useTravelStore()
const uiStore = useUiStore()
const router = useRouter()
const route = useRoute()

const mode = ref<AuthMode>('login')
const form = reactive({
  username: '',
  password: '',
})

const canSubmit = computed(
  () => form.username.trim().length >= 3 && form.password.length >= 6 && !authStore.loading,
)

const submit = async () => {
  if (!canSubmit.value) {
    return
  }

  const action = mode.value === 'login' ? authStore.login : authStore.register
  const success = await action(form.username, form.password)
  if (!success) {
    uiStore.notify('error', authStore.error || 'Authentication failed')
    return
  }

  travelStore.$reset()
  uiStore.notify('success', mode.value === 'login' ? 'Logged in' : 'Account created')

  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
  await router.replace(redirect)
}
</script>

<template>
  <div
    class="flex min-h-full items-center justify-center bg-[radial-gradient(circle_at_top,#e8f8f2_0%,#eef4ff_45%,#f8fafc_100%)] px-6 py-10"
  >
    <section class="w-full max-w-sm rounded-3xl bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.14)]">
      <header>
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">Travel Assistant</p>
        <h1 class="mt-2 text-2xl font-extrabold text-slate-900">Sign in to your workspace</h1>
        <p class="mt-2 text-sm text-slate-500">Your drafts and history are isolated per account.</p>
      </header>

      <div class="mt-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          class="rounded-xl px-3 py-2 text-sm font-semibold transition"
          :class="mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'"
          @click="mode = 'login'"
        >
          Login
        </button>
        <button
          type="button"
          class="rounded-xl px-3 py-2 text-sm font-semibold transition"
          :class="mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'"
          @click="mode = 'register'"
        >
          Register
        </button>
      </div>

      <form class="mt-5 space-y-4" @submit.prevent="submit">
        <label class="block space-y-1">
          <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">Username</span>
          <input
            v-model="form.username"
            type="text"
            autocomplete="username"
            placeholder="at least 3 characters"
            class="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </label>

        <label class="block space-y-1">
          <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">Password</span>
          <input
            v-model="form.password"
            type="password"
            autocomplete="current-password"
            placeholder="at least 6 characters"
            class="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </label>

        <p v-if="authStore.error" class="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {{ authStore.error }}
        </p>

        <button
          type="submit"
          :disabled="!canSubmit"
          class="w-full rounded-2xl px-4 py-2.5 text-sm font-bold text-white transition"
          :class="canSubmit ? 'bg-emerald-600 hover:bg-emerald-500' : 'cursor-not-allowed bg-slate-300'"
        >
          {{ authStore.loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account' }}
        </button>
      </form>
    </section>
  </div>
</template>
