<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const emit = defineEmits<{ close: [] }>()
defineProps<{ open?: boolean }>()

const groups = computed(() => [
  {
    label: '',
    links: [
      { to: '/', label: '首页', icon: 'house' },
      { to: '/wishes', label: '心愿墙', icon: 'heart' }
    ]
  },
  {
    label: '探索',
    links: [
      { to: '/assess', label: '测评', icon: 'clipboard-check' },
      { to: '/articles', label: '阅读', icon: 'bookmark' },
      { to: '/chat', label: '聊聊', icon: 'message-square' },
      { to: '/breathe', label: '呼吸', icon: 'leaf' }
    ]
  },
  {
    label: '我的',
    links: [
      {
        to: user.value ? `/user/${user.value.uid}` : '/profile',
        label: '我的主页',
        icon: 'user'
      }
    ]
  }
])

function isActive(path: string) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path)
}

function navigate(to: string) {
  router.push(to)
  emit('close')
}
</script>

<template>
  <aside class="app-sidebar" :class="{ 'is-open': open }" aria-label="功能导航">
    <div v-for="(group, index) in groups" :key="group.label || index" class="sidebar-group">
      <p v-if="group.label" class="group-label">{{ group.label }}</p>

      <mao-button
        v-for="link in group.links"
        :key="link.to"
        block
        size="sm"
        :aria-label="link.label"
        :aria-current="isActive(link.to) ? 'page' : undefined"
        :color="isActive(link.to) ? 'primary' : 'neutral'"
        :variant="isActive(link.to) ? 'flat' : 'light'"
        class="sidebar-link"
        @click="navigate(link.to)"
      >
        <span class="sidebar-icon">
          <mao-icon :name="link.icon" size="17"></mao-icon>
        </span>
        <span class="full-label">{{ link.label }}</span>
      </mao-button>
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  position: fixed;
  inset: var(--app-topbar-height) auto 0 0;
  z-index: 15;
  width: 72px;
  padding: 18px 12px 24px;
  background: transparent;
  overflow-y: auto;
  overflow-x: hidden;
  transition:
    width 320ms var(--lyxy-ease-out),
    transform 260ms var(--lyxy-ease-out),
    background-color var(--mt-dur) var(--mt-ease);
  scrollbar-width: thin;
  scrollbar-color: var(--mt-border) transparent;
}

.app-sidebar.is-open {
  width: var(--app-sidebar-width);
  transform: translateX(0);
  background: transparent;
}

.app-sidebar:not(.is-open) .group-label {
  display: none;
}

.app-sidebar.is-open .group-label {
  animation: lyxy-fade 240ms var(--mt-ease) both;
}

.app-sidebar::-webkit-scrollbar {
  width: 6px;
}

.app-sidebar::-webkit-scrollbar-thumb {
  border-radius: var(--mt-radius-pill);
  background: var(--mt-border);
}

.app-sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sidebar-group + .sidebar-group {
  margin-top: 12px;
}

.group-label {
  padding: 12px 12px 6px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
}

.sidebar-link {
  position: relative;
  justify-content: flex-start;
  min-height: 38px;
  gap: 12px;
  padding-inline: 12px;
  border-radius: 8px;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    color var(--mt-dur-fast) var(--mt-ease);
}

.sidebar-icon {
  display: inline-flex;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  color: var(--mt-text-muted);
  transition: color var(--mt-dur-fast) var(--mt-ease);
}

.sidebar-link[aria-current="page"] .sidebar-icon {
  color: var(--mt-primary-text);
}

.sidebar-link[aria-current="page"] {
  background: transparent;
}

.sidebar-link[aria-current="page"]::before {
  content: "";
  position: absolute;
  left: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--mt-primary);
}

.sidebar-link[aria-current="page"] .full-label {
  color: var(--mt-primary-text);
  font-weight: 650;
}

.full-label {
  overflow: hidden;
  max-width: 140px;
  opacity: 1;
  white-space: nowrap;
  transition:
    opacity 180ms var(--mt-ease),
    max-width 260ms var(--lyxy-ease-out);
}

.app-sidebar:not(.is-open) .sidebar-link {
  width: 48px;
  justify-content: center;
  gap: 0;
  padding-inline: 0;
}

.app-sidebar:not(.is-open) .full-label {
  max-width: 0;
  opacity: 0;
}

.app-sidebar.is-open .sidebar-link:hover {
  background: var(--mt-surface-2);
}

.app-sidebar.is-open .sidebar-link[aria-current="page"]:hover {
  background: transparent;
}

@media (max-width: 900px) {
  .app-sidebar {
    width: var(--app-sidebar-width);
    transform: translateX(-100%);
    background: color-mix(in srgb, var(--mt-bg, #f6f7f9) 88%, transparent);
    box-shadow: var(--mt-shadow-overlay);
    -webkit-backdrop-filter: blur(24px) saturate(150%);
    backdrop-filter: blur(24px) saturate(150%);
  }

  .app-sidebar.is-open {
    transform: translateX(0);
    background: color-mix(in srgb, var(--mt-bg, #f6f7f9) 88%, transparent);
  }

  .app-sidebar:not(.is-open) .group-label {
    display: block;
  }

  .app-sidebar:not(.is-open) .full-label {
    max-width: 140px;
    opacity: 1;
  }

  .app-sidebar:not(.is-open) .sidebar-link {
    width: auto;
    justify-content: flex-start;
    gap: 12px;
    padding-inline: 12px;
  }
}
</style>
