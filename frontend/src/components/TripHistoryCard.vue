<script setup lang="ts">
import { CalendarDays, Wallet } from 'lucide-vue-next'
import type { TripHistoryItem } from '../types/travel'

defineProps<{
  trip: TripHistoryItem
}>()
</script>

<template>
  <article class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h3 class="text-base font-bold text-slate-900">{{ trip.destination }}</h3>
        <p class="mt-1 text-xs font-medium text-slate-500">{{ trip.status }}</p>
      </div>
      <span class="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
        {{ trip.tag }}
      </span>
    </div>
    <div class="mt-3 space-y-1 text-xs text-slate-600">
      <p class="flex items-center gap-1">
        <CalendarDays class="h-3.5 w-3.5" />
        {{ trip.dateRange }}
      </p>
      <p class="flex items-center gap-1">
        <Wallet class="h-3.5 w-3.5" />
        预算约 ¥{{ trip.budget }}
      </p>
    </div>
  </article>
</template>
