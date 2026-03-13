<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <div class="min-h-screen w-full bg-[radial-gradient(circle_at_top,#dff5ef_0%,#eef4ff_40%,#f4f6fb_100%)] p-0 md:p-6">
    <div
      class="mx-auto h-screen w-full max-w-[430px] overflow-hidden bg-white shadow-none md:h-[92vh] md:rounded-[2rem] md:shadow-[0_20px_80px_rgba(15,23,42,0.15)]"
    >
      <RouterView />
    </div>
  </div>
</template>
