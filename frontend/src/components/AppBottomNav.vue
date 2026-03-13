<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Compass, CalendarRange, UserRound } from 'lucide-vue-next'

const route = useRoute()

const navItems = [
  { path: '/', label: '发现', icon: Compass },
  { path: '/plan', label: '行程', icon: CalendarRange },
  { path: '/profile', label: '我的', icon: UserRound },
]

const isActive = (path: string) => {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}
</script>

<template>
  <nav
    class="absolute bottom-0 left-0 right-0 border-t border-slate-200 bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pt-2 backdrop-blur"
  >
    <ul class="grid grid-cols-3 gap-2">
      <li v-for="item in navItems" :key="item.path">
        <RouterLink
          :to="item.path"
          class="flex h-[58px] items-center justify-center rounded-2xl transition"
          :class="
            isActive(item.path)
              ? 'bg-emerald-50 text-emerald-700'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
          "
        >
          <div class="flex flex-col items-center gap-1">
            <component :is="item.icon" class="h-5 w-5" />
            <span class="text-[11px] font-semibold">{{ item.label }}</span>
          </div>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
