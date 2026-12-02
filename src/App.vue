<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import AppNav from '@/components/AppNav.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import SplashScreen from '@/components/SplashScreen.vue'
import { useAuth } from '@/composables/useAuth'

const { ensureAuth } = useAuth()

const router = useRouter()
const route = useRoute()
const showSplash = ref(true)
const routeLoading = ref(false)
let minLoadTimer: number | undefined

router.beforeEach(() => {
  window.clearTimeout(minLoadTimer)
  routeLoading.value = true
})

router.afterEach(() => {
  // 保持最短展示时间，避免一闪而过造成闪烁
  minLoadTimer = window.setTimeout(() => (routeLoading.value = false), 320)
})

const menuQuery = window.matchMedia('(max-width: 900px)')
const isMobile = ref(menuQuery.matches)
const sidebarOpen = ref(!isMobile.value && localStorage.getItem('lyxy:sidebar:open') !== 'false')
const isAuthPage = computed(() => route.name === 'login')

function syncViewport() {
  isMobile.value = menuQuery.matches
  sidebarOpen.value = isMobile.value ? false : localStorage.getItem('lyxy:sidebar:open') !== 'false'
}

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value
  if (!isMobile.value) {
    localStorage.setItem('lyxy:sidebar:open', String(sidebarOpen.value))
  }
}

function closeMobileSidebar() {
  if (isMobile.value) sidebarOpen.value = false
}

onMounted(() => {
  menuQuery.addEventListener('change', syncViewport)
  ensureAuth()
})
onUnmounted(() => {
  menuQuery.removeEventListener('change', syncViewport)
  window.clearTimeout(minLoadTimer)
})
</script>

<template>
  <Transition name="splash-fade">
    <SplashScreen v-if="showSplash" @done="showSplash = false" />
  </Transition>

  <Transition name="route-bar">
    <div v-if="routeLoading" class="route-loading" aria-hidden="true">
      <span class="route-loading-bar"></span>
    </div>
  </Transition>

  <div class="app-shell">
    <AppNav @toggle-sidebar="toggleSidebar" />
    <Transition name="backdrop">
      <button
        v-if="sidebarOpen && isMobile && !isAuthPage"
        class="sidebar-backdrop"
        type="button"
        aria-label="关闭侧边栏"
        @click="sidebarOpen = false"
      ></button>
    </Transition>
    <AppSidebar v-if="!isAuthPage" :open="sidebarOpen" @close="closeMobileSidebar" />
    <main
      class="app-content"
      :class="{ 'sidebar-expanded': sidebarOpen && !isAuthPage, 'auth-layout': isAuthPage }"
    >
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="view" mode="out-in">
          <component :is="Component" :key="current.path" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
/* ── 开屏淡出 ───────────────────────────── */
.splash-fade-leave-active {
  transition: opacity 300ms var(--lyxy-ease-soft);
}
.splash-fade-leave-to {
  opacity: 0;
}

/* ── 路由加载进度条 ─────────────────────── */
.route-loading {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 60;
  height: 3px;
  overflow: hidden;
  background: color-mix(in srgb, var(--mt-primary) 12%, transparent);
}

.route-loading-bar {
  display: block;
  width: 40%;
  height: 100%;
  border-radius: var(--mt-radius-pill);
  background: linear-gradient(90deg, transparent, var(--mt-primary) 40%, var(--mt-success));
  box-shadow: 0 0 12px color-mix(in srgb, var(--mt-primary) 50%, transparent);
  animation: route-indeterminate 1.1s var(--lyxy-ease-soft) infinite;
}

@keyframes route-indeterminate {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(350%);
  }
}

.route-bar-enter-active {
  transition: opacity 180ms var(--lyxy-ease-out);
}
.route-bar-leave-active {
  transition: opacity 240ms var(--lyxy-ease-soft);
}
.route-bar-enter-from,
.route-bar-leave-to {
  opacity: 0;
}

.app-content {
  min-height: 100vh;
  padding-top: var(--app-topbar-height);
  padding-left: 72px;
  transition: padding-left 320ms var(--lyxy-ease-out);
}

.app-content.sidebar-expanded {
  padding-left: var(--app-sidebar-width);
}

.app-content.auth-layout {
  padding-left: 0;
}

.sidebar-backdrop {
  display: none;
}

.view-enter-active {
  transition:
    opacity 280ms var(--lyxy-ease-out),
    transform 280ms var(--lyxy-ease-out);
}

.view-leave-active {
  transition:
    opacity 140ms var(--lyxy-ease-soft),
    transform 140ms var(--lyxy-ease-soft);
}

.view-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.view-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.backdrop-enter-active,
.backdrop-leave-active {
  transition: opacity 220ms var(--lyxy-ease-soft);
}

.backdrop-enter-from,
.backdrop-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .app-content {
    padding-left: 0;
  }

  .sidebar-backdrop {
    position: fixed;
    inset: 0 0 0 var(--app-sidebar-width);
    z-index: 10;
    display: block;
    width: auto;
    height: auto;
    padding: 0;
    border: 0;
    background: rgb(0 0 0 / 0.34);
  }

  .app-content.sidebar-expanded {
    padding-left: 0;
  }
}
</style>
