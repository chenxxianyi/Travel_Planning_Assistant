<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Download, Smartphone, X } from 'lucide-vue-next'
import { useUiStore } from '../stores/ui'

type DeferredPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const uiStore = useUiStore()
const deferredPrompt = ref<DeferredPromptEvent | null>(null)
const dismissed = ref(false)
const installed = ref(false)

const visible = computed(() => !dismissed.value && !installed.value && !!deferredPrompt.value)

const onBeforeInstallPrompt = (event: Event) => {
  event.preventDefault()
  deferredPrompt.value = event as DeferredPromptEvent
}

const onAppInstalled = () => {
  installed.value = true
  deferredPrompt.value = null
  uiStore.notify('success', '应用已安装到设备。')
}

const install = async () => {
  if (!deferredPrompt.value) {
    return
  }

  await deferredPrompt.value.prompt()
  const choice = await deferredPrompt.value.userChoice
  if (choice.outcome === 'dismissed') {
    uiStore.notify('info', '你已取消安装。')
  }
  deferredPrompt.value = null
}

const dismiss = () => {
  dismissed.value = true
}

onMounted(() => {
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('appinstalled', onAppInstalled)
})

onUnmounted(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.removeEventListener('appinstalled', onAppInstalled)
})
</script>

<template>
  <Transition name="install-banner">
    <div
      v-if="visible"
      class="absolute bottom-24 left-4 right-4 z-50 rounded-2xl border border-emerald-200 bg-emerald-50/95 p-3 shadow-lg backdrop-blur"
    >
      <div class="flex items-start gap-3">
        <div class="mt-0.5 rounded-lg bg-white p-1.5 text-emerald-700">
          <Smartphone class="h-4 w-4" />
        </div>
        <div class="flex-1">
          <p class="text-xs font-semibold text-emerald-800">安装应用</p>
          <p class="mt-0.5 text-xs text-emerald-700">
            添加到手机桌面后可更快打开，并支持离线访问。
          </p>
          <button
            type="button"
            class="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
            @click="install"
          >
            <Download class="h-3.5 w-3.5" />
            立即安装
          </button>
        </div>
        <button type="button" class="rounded-full p-1 text-emerald-700 hover:bg-emerald-100" @click="dismiss">
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.install-banner-enter-active,
.install-banner-leave-active {
  transition: all 0.2s ease;
}

.install-banner-enter-from,
.install-banner-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
