<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import WishCard from '@/components/WishCard.vue'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'

const store = useWishesStore()
const router = useRouter()
const { user, ready, ensureAuth } = useAuth()

const now = ref(new Date())
let clockTimer: number | undefined

onMounted(() => {
  clockTimer = window.setInterval(() => (now.value = new Date()), 30_000)
  ensureAuth()
  store.ensureLoaded()
})
onBeforeUnmount(() => { if (clockTimer) window.clearInterval(clockTimer) })

const clockLabel = computed(() => {
  const h = String(now.value.getHours()).padStart(2, '0')
  const m = String(now.value.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
})

const draft = ref('')
const posted = ref(false)
const posting = ref(false)
const postError = ref('')
const canPost = computed(() => draft.value.trim().length >= 2 && !posting.value)

function setDraft(event: Event) {
  draft.value = eventValue(event).slice(0, 200)
  postError.value = ''
}

async function submitWish() {
  if (!canPost.value) return
  if (!ready.value) await ensureAuth()
  posting.value = true
  postError.value = ''
  try {
    await store.addWish(draft.value.trim(), user.value?.name || '匿名')
    draft.value = ''
    posted.value = true
    window.setTimeout(() => (posted.value = false), 3200)
  } catch {
    postError.value = '没挂上去，可能是网络断了，再试一次。'
  } finally { posting.value = false }
}

const visibleWishes = computed(() => store.wishes.slice(0, 8))
</script>

<template>
  <div class="page container">
    <!-- Hero：写一句心愿 -->
    <section class="hero" aria-label="写一句心愿">
      <div class="hero-left">
        <p class="eyebrow">
          <span class="live-dot" aria-hidden="true"></span>
          心愿墙 · {{ store.total }} 条
        </p>
        <h1 class="hero-title">写一句，挂上去。</h1>
        <p class="hero-sub">此刻想说点什么，不用留名。</p>

        <mao-card bordered padding="lg" class="hero-composer">
          <div class="mt-card-body">
            <mao-text-area
              placeholder="此刻想说点什么，不用留名。"
              rows="2"
              :value="draft"
              @mt-input="setDraft"
            ></mao-text-area>
            <div class="composer-foot">
              <span class="faint">
                {{ user ? `会以「${user.name}」挂上去` : '不用登录，会以「匿名」挂上去' }}
              </span>
              <mao-button color="primary" :disabled="!canPost ? '' : undefined" @click="submitWish">
                {{ posting ? '正在挂…' : '挂上去' }}
              </mao-button>
            </div>
            <mao-notice v-if="posted" tone="sage">挂好了，往下就能看到。</mao-notice>
            <mao-notice v-else-if="postError" tone="danger">{{ postError }}</mao-notice>
          </div>
        </mao-card>
      </div>
    </section>

    <!-- 主区：信息流 + 右栏 -->
    <div class="home-grid">
      <div class="feed-column">
        <mao-header name="看看大家说了什么" description="看到哪句想回，就回一句。"></mao-header>

        <div class="feed">
          <mao-notice v-if="store.degraded && visibleWishes.length" tone="blue">
            完整的心愿墙有点慢，先给你看最新的几条。
          </mao-notice>

          <p v-if="store.loading && !visibleWishes.length" class="feed-empty muted">
            正在把墙上的话取回来……
          </p>

          <mao-card v-else-if="store.error && !visibleWishes.length" bordered padding="md">
            <div class="mt-card-body">
              <p class="muted">{{ store.error }}</p>
              <mao-button variant="bordered" size="sm" @click="store.refresh()">再试一次</mao-button>
            </div>
          </mao-card>

          <p v-else-if="!visibleWishes.length" class="feed-empty muted">
            这一栏还没有人说话，你可以第一个。
          </p>

          <template v-else>
            <mao-card
              v-for="(wish, index) in visibleWishes"
              :key="wish.id"
              transparent
              padding="sm"
              class="feed-item"
              :style="{ '--i': index }"
            >
              <div class="mt-card-body"><WishCard :wish="wish" /></div>
            </mao-card>
          </template>
        </div>

        <mao-button variant="bordered" class="feed-more" @click="router.push('/wishes')">
          看看墙上全部 {{ store.total }} 条
          <mao-icon name="arrow-right" size="16"></mao-icon>
        </mao-button>
      </div>

      <!-- 右栏：1280px 以下隐藏 -->
      <aside class="home-rail" aria-label="更多入口">
        <mao-card bordered padding="lg" class="rail-card">
          <div class="mt-card-body rail-body">
            <div class="rail-header">
              <span class="rail-kicker">歇一会儿</span>
              <mao-icon name="moon" size="16"></mao-icon>
            </div>

            <!-- 呼吸 -->
            <div class="breath">
              <div class="breath-orb" aria-hidden="true"></div>
              <div class="breath-copy">
                <strong>跟着圆呼吸</strong>
                <span>吸 4s · 停 7s · 呼 8s</span>
              </div>
            </div>
            <mao-button color="primary" block @click="router.push('/breathe')">走三轮</mao-button>

            <mao-divider></mao-divider>

            <nav class="rail-links">
              <RouterLink v-for="link in [
                { to: '/assess', label: '做一份心理测评', icon: 'clipboard-check' },
                { to: '/articles', label: '翻两篇有出处的文章', icon: 'book-open' },
                { to: '/chat', label: '找个人说说话', icon: 'message-square' }
              ]" :key="link.to" :to="link.to">
                <mao-icon :name="link.icon" size="16"></mao-icon>
                <span>{{ link.label }}</span>
                <mao-icon name="arrow-right" size="14"></mao-icon>
              </RouterLink>
            </nav>

            <p class="rail-note faint">
              如果很难受，可以拨打
              <mao-link href="tel:4001619995" color="danger" underline="hover">400-161-9995</mao-link>
            </p>
          </div>
        </mao-card>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.home-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(280px, 22vw, 340px);
  gap: var(--mt-space-6);
  align-items: start;
  margin-top: var(--mt-space-6);
}

/* Hero */
.hero {
  animation: lyxy-fade 400ms var(--mt-ease) both;
}
.hero-title {
  margin-top: var(--mt-space-2);
  font-family: var(--mt-font-display);
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 650;
  line-height: var(--mt-lh-tight);
}
.hero-sub {
  margin-top: var(--mt-space-2);
  color: var(--mt-muted);
  font-size: var(--mt-fs-md);
}
.live-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--mt-sage);
  animation: lyxy-pulse 3.2s var(--mt-ease) infinite;
}
.hero-composer { margin-top: var(--mt-space-4); }
.composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--mt-space-3);
  margin-top: var(--mt-space-3);
}

/* 信息流 */
.feed-column { display: flex; flex-direction: column; gap: var(--mt-space-4); min-width: 0; }
.feed { display: flex; flex-direction: column; gap: var(--mt-space-1); }
.feed-item {
  animation: lyxy-rise 500ms var(--mt-ease) both;
  animation-delay: calc(var(--i, 0) * 35ms);
}
.feed-item + .feed-item {
  border-top: 1px solid var(--mt-border);
}
.feed-empty { padding: var(--mt-space-5) 0; text-align: center; }
.feed-more { align-self: flex-start; }

/* 右栏 */
.home-rail { position: sticky; top: calc(var(--app-topbar-height) + var(--mt-space-4)); }
.rail-body { display: flex; flex-direction: column; gap: var(--mt-space-4); }
.rail-header {
  display: flex; align-items: center; justify-content: space-between;
  color: var(--mt-faint); font-family: var(--mt-mono); font-size: var(--mt-fs-xs); letter-spacing: 0.08em;
}
.rail-kicker { text-transform: uppercase; }

.breath {
  display: flex; align-items: center; gap: var(--mt-space-3);
  padding: var(--mt-space-3); border-radius: var(--mt-radius-lg);
  background: var(--mt-surface-2);
}
.breath-orb {
  width: 44px; height: 44px; border-radius: 50%;
  background: var(--mt-accent);
  box-shadow: 0 0 0 3px var(--mt-accent-soft);
  animation: lyxy-breathe 19s var(--mt-ease) infinite;
}
.breath-copy { display: flex; flex-direction: column; gap: 2px; }
.breath-copy span { color: var(--mt-muted); font-size: var(--mt-fs-xs); }

.rail-links { display: flex; flex-direction: column; gap: var(--mt-space-1); }
.rail-links a {
  display: flex; align-items: center; gap: var(--mt-space-2);
  padding: var(--mt-space-2) var(--mt-space-1);
  border-radius: var(--mt-radius);
  color: var(--mt-muted); font-size: var(--mt-fs-sm);
  transition: color var(--mt-dur-fast) var(--mt-ease), background-color var(--mt-dur-fast) var(--mt-ease);
}
.rail-links a:hover { color: var(--mt-text); background: var(--mt-surface-2); }
.rail-links a mao-icon:last-child { opacity: 0.4; margin-left: auto; transition: opacity var(--mt-dur-fast) var(--mt-ease); }
.rail-links a:hover mao-icon:last-child { opacity: 1; color: var(--mt-accent); }

.rail-note { font-size: var(--mt-fs-xs); line-height: 1.7; }

/* 响应式 */
@media (max-width: 1280px) {
  .home-grid { grid-template-columns: 1fr; }
  .home-rail { display: none; }
}
@media (max-width: 640px) {
  .composer-foot { flex-direction: column; align-items: stretch; }
  .composer-foot mao-button { width: 100%; }
}
</style>
