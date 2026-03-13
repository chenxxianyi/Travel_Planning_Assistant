<script setup lang="ts">
import { MapPin, Star } from 'lucide-vue-next'
import type { Destination } from '../types/travel'

defineProps<{
  destination: Destination
}>()

defineEmits<{
  add: [destinationId: number]
}>()
</script>

<template>
  <article class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div class="relative h-40 w-full overflow-hidden">
      <img
        :src="destination.image"
        :alt="destination.name"
        class="h-full w-full object-cover transition duration-500 hover:scale-105"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
      <p
        class="absolute bottom-2 left-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700"
      >
        {{ destination.region }}
      </p>
    </div>
    <div class="space-y-3 p-4">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">{{ destination.name }}</h3>
        <p class="flex shrink-0 items-center gap-1 text-sm font-bold text-amber-500">
          <Star class="h-4 w-4 fill-amber-400" />
          {{ destination.rating.toFixed(1) }}
        </p>
      </div>
      <p class="text-sm leading-5 text-slate-600">{{ destination.description }}</p>
      <div class="flex items-center justify-between">
        <p class="text-xs font-semibold text-slate-500">推荐 {{ destination.days }} 天</p>
        <button
          class="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
          type="button"
          @click="$emit('add', destination.id)"
        >
          <MapPin class="h-3.5 w-3.5" />
          加入行程
        </button>
      </div>
    </div>
  </article>
</template>
