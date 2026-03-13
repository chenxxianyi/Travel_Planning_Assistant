<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppBottomNav from '../components/AppBottomNav.vue'
import AppToastStack from '../components/AppToastStack.vue'
import PwaInstallBanner from '../components/PwaInstallBanner.vue'
</script>

<template>
  <div class="relative flex h-full flex-col bg-slate-50">
    <AppToastStack />
    <PwaInstallBanner />
    <main class="flex-1 overflow-y-auto pb-24">
      <RouterView />
    </main>
    <AppBottomNav />
  </div>
</template>
