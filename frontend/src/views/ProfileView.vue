<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { Bell, CircleHelp, LogOut, Settings2 } from 'lucide-vue-next'
import SectionTitle from '../components/SectionTitle.vue'
import TripHistoryCard from '../components/TripHistoryCard.vue'
import { useTravelStore } from '../stores/travel'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'

const travelStore = useTravelStore()
const authStore = useAuthStore()
const uiStore = useUiStore()
const router = useRouter()

const { profileTags, tripHistory } = storeToRefs(travelStore)
const { user } = storeToRefs(authStore)

const logout = async () => {
  await authStore.logout()
  travelStore.$reset()
  uiStore.notify('info', 'Logged out')
  await router.replace('/login')
}
</script>

<template>
  <div class="space-y-6 px-5 pb-6 pt-5">
    <header class="rounded-[2rem] bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <img
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200"
            alt="avatar"
            class="h-14 w-14 rounded-2xl object-cover"
          />
          <div>
            <p class="text-base font-extrabold text-slate-900">{{ user?.username || 'Traveler' }}</p>
            <p class="mt-1 text-xs font-medium text-slate-500">Your history and drafts are private</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Settings2 class="h-3.5 w-3.5" />
            Settings
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
            @click="logout"
          >
            <LogOut class="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
      <div class="mt-4 grid grid-cols-3 gap-2">
        <div class="rounded-2xl bg-slate-50 px-3 py-3 text-center">
          <p class="text-xs font-medium text-slate-500">Saved places</p>
          <p class="mt-1 text-base font-bold text-slate-900">36</p>
        </div>
        <div class="rounded-2xl bg-slate-50 px-3 py-3 text-center">
          <p class="text-xs font-medium text-slate-500">Trips done</p>
          <p class="mt-1 text-base font-bold text-slate-900">8</p>
        </div>
        <div class="rounded-2xl bg-slate-50 px-3 py-3 text-center">
          <p class="text-xs font-medium text-slate-500">Drafts</p>
          <p class="mt-1 text-base font-bold text-slate-900">3</p>
        </div>
      </div>
    </header>

    <section>
      <SectionTitle title="History" subtitle="Continue editing any previous plan" />
      <div class="space-y-3">
        <TripHistoryCard v-for="item in tripHistory" :key="item.id" :trip="item" />
      </div>
    </section>

    <section>
      <SectionTitle title="Preference Tags" subtitle="Used to improve recommendations" />
      <div class="flex flex-wrap gap-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <span
          v-for="tag in profileTags"
          :key="tag"
          class="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
        >
          {{ tag }}
        </span>
      </div>
    </section>

    <section class="grid grid-cols-2 gap-3">
      <button
        type="button"
        class="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 shadow-sm"
      >
        <Bell class="h-4 w-4" />
        Notifications
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 shadow-sm"
      >
        <CircleHelp class="h-4 w-4" />
        Help
      </button>
    </section>
  </div>
</template>
