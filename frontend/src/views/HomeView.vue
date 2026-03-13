<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { Search, Sparkles, SlidersHorizontal } from 'lucide-vue-next'
import DestinationCard from '../components/DestinationCard.vue'
import SectionTitle from '../components/SectionTitle.vue'
import { useTravelStore } from '../stores/travel'

const travelStore = useTravelStore()
const router = useRouter()
const { quickFilters, filteredDestinations, bootstrapping } = storeToRefs(travelStore)

const searchQuery = computed({
  get: () => travelStore.exploreQuery,
  set: (value: string) => {
    travelStore.setExploreQuery(value)
  },
})

const applyFilter = (filter: string) => {
  travelStore.setExploreQuery(filter)
}

const addDestinationToDraft = async (destinationId: number) => {
  const ok = await travelStore.addDestinationToDraft(destinationId)
  if (ok) {
    await router.push('/plan')
  }
}
</script>

<template>
  <div class="space-y-6 px-5 pb-6 pt-5">
    <header
      class="rounded-[2rem] bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 px-5 pb-5 pt-6 text-white shadow-[0_12px_40px_rgba(16,185,129,0.35)]"
    >
      <p class="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100">旅行规划助手</p>
      <h1 class="mt-2 text-2xl font-extrabold leading-tight">把灵感变成可执行的旅行计划</h1>
      <div class="mt-5 flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-3 backdrop-blur">
        <Search class="h-5 w-5 text-white/80" />
        <input
          v-model="searchQuery"
          type="text"
          class="w-full bg-transparent text-sm font-medium text-white placeholder:text-white/70 focus:outline-none"
          placeholder="搜索目的地、风格、关键词"
        />
      </div>
    </header>

    <section>
      <SectionTitle title="快速筛选" subtitle="常用偏好一键切换" />
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="filter in quickFilters"
          :key="filter"
          type="button"
          class="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700"
          @click="applyFilter(filter)"
        >
          {{ filter }}
        </button>
      </div>
    </section>

    <section>
      <SectionTitle title="推荐目的地" subtitle="根据你的近期偏好生成">
        <template #action>
          <button type="button" class="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
            <SlidersHorizontal class="h-3.5 w-3.5" />
            调整
          </button>
        </template>
      </SectionTitle>

      <div v-if="bootstrapping" class="space-y-3">
        <div
          v-for="index in 2"
          :key="index"
          class="animate-pulse rounded-3xl border border-slate-200 bg-white p-4"
        >
          <div class="h-36 rounded-2xl bg-slate-200"></div>
          <div class="mt-4 h-4 w-2/3 rounded bg-slate-200"></div>
          <div class="mt-3 h-3 w-full rounded bg-slate-100"></div>
          <div class="mt-2 h-3 w-5/6 rounded bg-slate-100"></div>
        </div>
      </div>

      <div v-else class="space-y-4">
        <DestinationCard
          v-for="destination in filteredDestinations"
          :key="destination.id"
          :destination="destination"
          @add="addDestinationToDraft"
        />
        <div
          v-if="filteredDestinations.length === 0"
          class="rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center"
        >
          <p class="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Sparkles class="h-4 w-4 text-emerald-500" />
            没有匹配结果，试试更宽泛的关键词。
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
