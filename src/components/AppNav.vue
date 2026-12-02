<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useTheme } from '@/composables/useTheme'
import type { Theme } from '@/composables/useTheme'
import AppModal from '@/components/AppModal.vue'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const router = useRouter()
const route = useRoute()
const { theme, setTheme } = useTheme()
const { user, logout } = useAuth()
const searchOpen = ref(false)
const settingsOpen = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const emit = defineEmits<{ toggleSidebar: [] }>()

type Destination = { to: string; label: string; icon: string; desc: string }

const profilePath = computed(() => (user.value ? `/user/${user.value.uid}` : '/profile'))
const showMenu = computed(() => route.name !== 'login')

const destinations = computed<Destination[]>(() => [
  { to: '/', label: '首页', icon: 'house', desc: '回到首页' },
  { to: '/wishes', label: '心愿墙', icon: 'heart', desc: '写下想说的话' },
  { to: '/assess', label: '心理测评', icon: 'clipboard-check', desc: '了解自己的状态' },
  { to: '/articles', label: '阅读与书籍', icon: 'bookmark', desc: '有出处的心理学文章' },
  { to: '/chat', label: '陪你聊聊', icon: 'message-square', desc: '找人说说' },
  { to: '/breathe', label: '呼吸与冥想', icon: 'leaf', desc: '跟着做几轮呼吸' },
  { to: profilePath.value, label: '我的主页', icon: 'user', desc: '看自己的动态与收藏' }
])

const results = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return destinations.value
  return destinations.value.filter(
    (item) =>
      item.label.toLowerCase().includes(keyword) || item.desc.toLowerCase().includes(keyword)
  )
})

function setQuery(event: Event) {
  query.value = (event.target as HTMLInputElement).value.slice(0, 40)
}

function go(to: string) {
  searchOpen.value = false
  query.value = ''
  router.push(to)
}

function onSearchKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && results.value.length) {
    event.preventDefault()
    go(results.value[0].to)
  }
}

watch(searchOpen, async (open) => {
  if (open) {
    query.value = ''
    await nextTick()
    searchInput.value?.focus()
  }
})

function primaryAction() {
  emit('toggleSidebar')
}

function changeTheme(event: Event) {
  setTheme(eventValue(event) as Theme)
}

async function doLogout() {
  settingsOpen.value = false
  await logout()
  router.push('/')
}
</script>

<template>
  <header class="app-nav">
    <div class="nav-inner">
      <div class="nav-start">
        <mao-button
          v-if="showMenu"
          variant="light"
          size="sm"
          icon
          aria-label="展开或收起侧边栏"
          @click="primaryAction"
        >
          <mao-icon name="menu" size="18"></mao-icon>
        </mao-button>

        <RouterLink to="/" class="nav-brand">
          <img class="brand-mascot" :src="mascotMain" alt="" />
          <span class="brand-text">
            <span class="brand-name">林影心语</span>
          </span>
        </RouterLink>
      </div>

      <div class="actions">
        <mao-button variant="light" size="sm" icon aria-label="搜索" @click="searchOpen = true">
          <mao-icon name="search" size="18"></mao-icon>
        </mao-button>

        <mao-button
          variant="light"
          size="sm"
          icon
          aria-label="设置"
          @click="settingsOpen = true"
        >
          <mao-icon name="settings-2" size="18"></mao-icon>
        </mao-button>

        <mao-button
          v-if="user"
          variant="light"
          color="neutral"
          size="sm"
          @click="router.push(profilePath)"
        >
          <mao-icon name="user" size="16"></mao-icon>
          {{ user.name }}
        </mao-button>
        <mao-button
          v-else-if="showMenu"
          color="primary"
          size="sm"
          @click="router.push('/login')"
        >
          <mao-icon name="user" size="16"></mao-icon>
          登录
        </mao-button>
      </div>
    </div>

    <!-- 搜索 -->
    <AppModal v-model:open="searchOpen" heading="搜索" size="md" variant="search">
      <div class="search-box">
        <mao-icon name="search" size="18"></mao-icon>
        <input
          ref="searchInput"
          type="text"
          :value="query"
          placeholder="搜索页面名称或功能…"
          aria-label="搜索页面"
          @input="setQuery"
          @keydown="onSearchKeydown"
        />
        <button v-if="query" class="clear-btn" type="button" aria-label="清空" @click="query = ''">
          <mao-icon name="x" size="14"></mao-icon>
        </button>
      </div>

      <div class="result-meta">
        <span>{{ query.trim() ? `找到 ${results.length} 个结果` : '所有页面' }}</span>
        <span class="result-hint">↵ 打开 · esc 关闭</span>
      </div>

      <div v-if="results.length" class="result-list">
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

      <div v-else class="search-empty">
        <img :src="mascotMain" alt="" />
        <p>没找到相关页面</p>
        <small>换个词试试，比如「呼吸」或「心愿」</small>
      </div>
    </AppModal>

    <!-- 设置 -->
    <AppModal v-model:open="settingsOpen" heading="设置" size="sm">
      <div class="settings-panel">
        <div class="settings-block">
          <div class="settings-label">
            <mao-icon name="sun" size="17"></mao-icon>
            <span>外观主题</span>
          </div>
          <mao-segmented label="主题" :value="theme" @mt-change="changeTheme">
            <mao-segment value="light">浅色</mao-segment>
            <mao-segment value="dark">深色</mao-segment>
          </mao-segmented>
        </div>

        <div class="settings-note">
          <span class="note-dot" aria-hidden="true"></span>
          <p>主题偏好会保存在当前浏览器里，下次打开还是你选的样子。</p>
        </div>

        <mao-button v-if="user" variant="bordered" block @click="doLogout">
          退出登录
        </mao-button>
      </div>
    </AppModal>
  </header>
</template>

<style scoped>
.app-nav {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 20;
  height: var(--app-topbar-height);
  background: transparent;
  animation: lyxy-fade 420ms var(--lyxy-ease-out) both;
}

.nav-inner {
  height: 100%;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.nav-start {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 4px 10px 4px 4px;
  border-radius: var(--mt-radius-pill);
  background: color-mix(in srgb, var(--mt-surface-1, #ffffff) 46%, transparent);
  box-shadow: 0 6px 24px rgb(15 23 42 / 0.06);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  backdrop-filter: blur(18px) saturate(160%);
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 2px 4px;
  border-radius: var(--mt-radius-sm);
  transition: opacity var(--mt-dur-fast) var(--mt-ease);
}

.nav-brand:hover {
  opacity: 0.72;
}

.brand-mascot {
  flex: none;
  width: 24px;
  height: 24px;
  object-fit: contain;
  border-radius: 50%;
  transition: transform 400ms var(--lyxy-ease-out);
}

.nav-brand:hover .brand-mascot {
  transform: rotate(-8deg) scale(1.06);
}

.brand-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.brand-name {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-sm);
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.2;
}

.actions {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: var(--mt-radius-pill);
  background: color-mix(in srgb, var(--mt-surface-1, #ffffff) 46%, transparent);
  box-shadow: 0 6px 24px rgb(15 23 42 / 0.06);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  backdrop-filter: blur(18px) saturate(160%);
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .nav-start,
  .actions {
    background: var(--mt-surface-1, #ffffff);
  }
}

/* ── 搜索 ───────────────────────────────── */

.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 14px;
  border: 0;
  border-radius: 14px;
  background: color-mix(in srgb, var(--mt-text-muted, #53595f) 12%, var(--mt-surface-1, #fff));
  color: var(--mt-text-muted);
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    box-shadow var(--mt-dur-fast) var(--mt-ease);
}

.search-box:focus-within {
  background: var(--mt-surface-1, #fff);
  box-shadow: inset 0 0 0 1.5px var(--mt-primary);
}

.search-box input {
  flex: 1;
  min-width: 0;
  height: 44px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--mt-text);
  font: inherit;
  font-size: var(--mt-fs-md);
}

.search-box input::placeholder {
  color: var(--mt-text-faint);
}

.clear-btn {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--mt-text-muted) 16%, transparent);
  color: var(--mt-text-muted);
}

.clear-btn:hover {
  color: var(--mt-text);
}

.result-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 14px 4px 6px;
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  letter-spacing: 0.03em;
}

.result-hint {
  padding: 3px 7px;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-surface-2);
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--mt-text);
  text-align: left;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    transform var(--mt-dur-fast) var(--mt-ease);
}

.result-item:hover,
.result-item:focus-visible {
  background: var(--mt-primary-soft);
  outline: 0;
}

.result-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--mt-primary-soft);
  color: var(--mt-primary-text);
}

.result-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.result-copy strong {
  font-size: var(--mt-fs-md);
  font-weight: 600;
}

.result-copy small {
  overflow: hidden;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-arrow {
  flex: none;
  color: var(--mt-text-faint);
  opacity: 0.5;
  transition:
    opacity var(--mt-dur-fast) var(--mt-ease),
    transform var(--mt-dur-fast) var(--mt-ease);
}

.result-item:hover .result-arrow {
  opacity: 1;
  transform: translateX(3px);
  color: var(--mt-primary);
}

.search-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26px 10px 20px;
  text-align: center;
}

.search-empty img {
  width: 84px;
  height: 84px;
  object-fit: contain;
  margin-bottom: 10px;
}

.search-empty p {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-lg);
}

.search-empty small {
  margin-top: 5px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
}

/* ── 设置 ───────────────────────────────── */

.settings-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.settings-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.settings-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--mt-text);
  font-size: var(--mt-fs-md);
  font-weight: 600;
}

.settings-label mao-icon {
  color: var(--mt-primary);
}

.settings-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--mt-surface-2);
}

.settings-note p {
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.7;
}

.note-dot {
  flex: none;
  width: 7px;
  height: 7px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--mt-success);
}

@media (max-width: 480px) {
  .nav-inner {
    padding: 8px 10px;
  }

  .nav-start {
    padding-right: 4px;
    gap: 6px;
  }

  .brand-name {
    font-size: var(--mt-fs-sm);
  }

  .actions {
    gap: 0;
  }

  .actions :deep(mao-button) {
    font-size: var(--mt-fs-xs);
  }
}
</style>
