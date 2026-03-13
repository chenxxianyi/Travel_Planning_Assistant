<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="mb-4 flex items-end justify-between gap-3">
    <div>
      <h2 class="text-lg font-extrabold tracking-tight text-slate-900">{{ title }}</h2>
      <p v-if="subtitle" class="mt-1 text-xs font-medium text-slate-500">{{ subtitle }}</p>
    </div>
    <slot name="action" />
  </div>
</template>
