<script setup lang="ts">
import { ChevronDown, Clock3, MapPinned } from 'lucide-vue-next'
import type { DayPlan } from '../types/travel'

defineProps<{
  dayPlan: DayPlan
  expanded: boolean
}>()

defineEmits<{
  toggle: [dayId: number]
}>()
</script>

<template>
  <article class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <button
      class="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
      type="button"
      @click="$emit('toggle', dayPlan.id)"
    >
      <div>
        <p class="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600">第 {{ dayPlan.day }} 天</p>
        <h3 class="mt-1 text-base font-bold text-slate-900">{{ dayPlan.title }}</h3>
      </div>
      <ChevronDown class="h-5 w-5 text-slate-400 transition" :class="expanded ? 'rotate-180' : ''" />
    </button>
    <div v-if="expanded" class="space-y-3 border-t border-slate-100 px-4 py-4">
      <div
        v-for="activity in dayPlan.activities"
        :key="activity.id"
        class="rounded-2xl bg-slate-50 px-3 py-3"
      >
        <p class="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Clock3 class="h-3.5 w-3.5" /> {{ activity.time }}
        </p>
        <p class="text-sm font-semibold text-slate-900">{{ activity.name }}</p>
        <p class="mt-1 flex items-center gap-1 text-xs text-slate-600">
          <MapPinned class="h-3.5 w-3.5" />
          {{ activity.location }}
        </p>
      </div>
    </div>
  </article>
</template>
