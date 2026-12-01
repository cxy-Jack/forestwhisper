<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { computed, ref, watch } from 'vue'
import { useTheme } from '@/composables/useTheme'
import type { Theme } from '@/composables/useTheme'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const router = useRouter()
const { theme, setTheme } = useTheme()
const { user } = useAuth()
const searchOpen = ref(false)
const settingsOpen = ref(false)
const query = ref('')
const emit = defineEmits<{ toggleSidebar: [] }>()

const destinations = [
  { to: '/', label: '首页', icon: 'house', desc: '回到首页' },
  { to: '/wishes', label: '心愿墙', icon: 'heart', desc: '写下想说的话' },
  { to: '/assess', label: '心理测评', icon: 'clipboard-list', desc: '了解自己的状态' },
  { to: '/articles', label: '阅读', icon: 'book-open', desc: '有出处的文章' },
  { to: '/chat', label: '聊聊', icon: 'message-square', desc: '找人说说' },
  { to: '/breathe', label: '呼吸', icon: 'leaf', desc: '跟着做几轮呼吸' },
  { to: '/profile', label: '我的足迹', icon: 'clock', desc: '看自己的记录' }
]

const results = computed(() => {
  const k = query.value.trim().toLowerCase()
  if (!k) return destinations
  return destinations.filter(
    (item) => item.label.toLowerCase().includes(k) || item.desc.toLowerCase().includes(k)
  )
})

function setQ(event: Event) {
  query.value = eventValue(event).slice(0, 40)
}
function go(to: string) {
  searchOpen.value = false
  query.value = ''
  router.push(to)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && results.value.length) go(results.value[0].to)
}
watch(searchOpen, (open) => { if (!open) query.value = '' })
function changeTheme(event: Event) { setTheme(eventValue(event) as Theme) }
</script>

<template>
  <header class="app-nav">
    <div class="nav-inner">
      <div class="nav-start">
        <mao-button variant="light" size="sm" icon aria-label="侧边栏" @click="emit('toggleSidebar')">
          <mao-icon name="menu" size="18"></mao-icon>
        </mao-button>

        <RouterLink to="/" class="nav-brand">
          <img class="brand-mascot" :src="mascotMain" alt="" />
          <span class="brand-text">
            <span class="brand-name">林影心语</span>
            <span class="brand-sub">夜里也开着</span>
          </span>
        </RouterLink>
      </div>

      <div class="nav-actions">
        <mao-button variant="light" size="sm" icon aria-label="搜索" @click="searchOpen = true">
          <mao-icon name="search" size="18"></mao-icon>
        </mao-button>

        <mao-button variant="light" size="sm" icon aria-label="设置" @click="settingsOpen = true">
          <mao-icon name="settings" size="18"></mao-icon>
        </mao-button>

        <mao-button v-if="user" variant="light" size="sm" @click="router.push('/profile')">
          <mao-avatar :label="(user.name || '匿').slice(0,1)" tone="accent" size="sm"></mao-avatar>
          {{ user.name }}
        </mao-button>
        <mao-button v-else color="primary" size="sm" @click="router.push('/login')">
          <mao-icon name="log-in" size="16"></mao-icon>
          登录
        </mao-button>
      </div>
    </div>

    <!-- 搜索：用 MaoTaUI 原生 dialog -->
    <mao-dialog :open="searchOpen" heading="搜索" size="md" closable @mt-close="searchOpen = false">
      <div class="search-box">
        <mao-icon name="search" size="18"></mao-icon>
        <input
          type="text"
          :value="query"
          placeholder="搜索页面名称或功能…"
          aria-label="搜索页面"
          @input="setQ"
          @keydown="onKeydown"
        />
        <button v-if="query" class="clear-btn" type="button" aria-label="清空" @click="query = ''">
          <mao-icon name="x" size="14"></mao-icon>
        </button>
      </div>

      <div class="result-meta">
        <span>{{ query.trim() ? `找到 ${results.length} 个` : '所有页面' }}</span>
        <span class="result-hint">↵ 打开 · Esc 关闭</span>
      </div>

      <div class="result-list">
        <button
          v-for="item in results"
          :key="item.to"
          class="result-item"
          type="button"
          @click="go(item.to)"
        >
          <span class="result-icon"><mao-icon :name="item.icon" size="18"></mao-icon></span>
          <span class="result-copy">
            <strong>{{ item.label }}</strong>
            <small>{{ item.desc }}</small>
          </span>
          <mao-icon class="result-arrow" name="arrow-right" size="16"></mao-icon>
        </button>
      </div>
    </mao-dialog>

    <!-- 设置 -->
    <mao-dialog :open="settingsOpen" heading="设置" size="sm" closable @mt-close="settingsOpen = false">
      <div class="settings-panel">
        <div class="settings-block">
          <div class="settings-label">
            <mao-icon name="palette" size="17"></mao-icon>
            <span>外观主题</span>
          </div>
          <mao-segmented label="主题" :value="theme" @mt-change="changeTheme">
            <mao-segment value="light">浅色</mao-segment>
            <mao-segment value="dark">深色</mao-segment>
          </mao-segmented>
        </div>
        <mao-notice tone="blue">主题偏好会保存在浏览器里，下次打开还是你选的样子。</mao-notice>
      </div>
    </mao-dialog>
  </header>
</template>

<style scoped>
.app-nav {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 20;
  height: var(--app-topbar-height);
  background: color-mix(in srgb, var(--mt-bg) 92%, transparent);
  border-bottom: 1px solid var(--mt-border);
  backdrop-filter: saturate(1.2);
}

.nav-inner {
  height: 100%;
  padding-inline: var(--mt-space-3);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mt-space-3);
}

.nav-start {
  display: flex;
  align-items: center;
  gap: var(--mt-space-2);
  min-width: 0;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: var(--mt-space-2);
  padding: 2px var(--mt-space-1);
  border-radius: var(--mt-radius-sm);
}

.brand-mascot {
  flex: none;
  width: 28px;
  height: 28px;
  object-fit: contain;
  border-radius: 50%;
  background: var(--mt-sage-soft);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.brand-name {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-md);
  font-weight: 600;
  line-height: 1.2;
}

.brand-sub {
  color: var(--mt-faint);
  font-size: 10px;
  letter-spacing: 0.14em;
  line-height: 1.2;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: var(--mt-space-1);
}

/* 搜索 */
.search-box {
  display: flex;
  align-items: center;
  gap: var(--mt-space-2);
  padding: 0 var(--mt-space-3);
  border: 1px solid var(--mt-border);
  border-radius: var(--mt-radius-lg);
  background: var(--mt-surface-2);
  color: var(--mt-muted);
  transition: border-color var(--mt-dur-fast) var(--mt-ease);
}
.search-box:focus-within { border-color: var(--mt-accent); }
.search-box input {
  flex: 1; min-width: 0; height: 40px; border: 0; outline: 0;
  background: transparent; color: var(--mt-text); font: inherit;
}
.search-box input::placeholder { color: var(--mt-faint); }

.clear-btn {
  display: grid; place-items: center;
  width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%;
  background: var(--mt-fill-neutral); color: var(--mt-muted);
}

.result-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: var(--mt-space-4) 0 var(--mt-space-2);
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
}

.result-list { display: flex; flex-direction: column; gap: var(--mt-space-1); }

.result-item {
  display: flex;
  align-items: center;
  gap: var(--mt-space-3);
  width: 100%; padding: var(--mt-space-3);
  border: 1px solid transparent; border-radius: var(--mt-radius);
  background: transparent; color: var(--mt-text); text-align: left;
  transition: border-color var(--mt-dur-fast) var(--mt-ease),
              background-color var(--mt-dur-fast) var(--mt-ease);
}
.result-item:hover, .result-item:focus-visible {
  border-color: var(--mt-border);
  background: var(--mt-surface-2);
  outline: 0;
}

.result-icon {
  display: grid; place-items: center;
  width: 36px; height: 36px;
  border-radius: var(--mt-radius);
  background: var(--mt-accent-soft); color: var(--mt-accent);
}

.result-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.result-copy strong { font-size: var(--mt-fs-md); font-weight: 600; }
.result-copy small { color: var(--mt-muted); font-size: var(--mt-fs-xs); }

.result-arrow { color: var(--mt-faint); opacity: 0.5; }
.result-item:hover .result-arrow { opacity: 1; color: var(--mt-accent); }

/* 设置 */
.settings-panel { display: flex; flex-direction: column; gap: var(--mt-space-4); }
.settings-block { display: flex; flex-direction: column; gap: var(--mt-space-3); }
.settings-label { display: flex; align-items: center; gap: var(--mt-space-2); font-weight: 600; }
.settings-label mao-icon { color: var(--mt-accent); }

@media (max-width: 680px) {
  .brand-sub { display: none; }
}
</style>
