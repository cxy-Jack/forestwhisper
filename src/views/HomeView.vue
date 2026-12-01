<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import WishCard from '@/components/WishCard.vue'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'
import mascotMain from '@/assets/mascot/lanzhu-main.png'
import nightWindow from '@/assets/illustrations/night-window.png'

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

onBeforeUnmount(() => {
  if (clockTimer) window.clearInterval(clockTimer)
})

const clockLabel = computed(() => {
  const hours = String(now.value.getHours()).padStart(2, '0')
  const minutes = String(now.value.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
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
  } finally {
    posting.value = false
  }
}

const visibleWishes = computed(() => store.wishes.slice(0, 8))

const railLinks = [
  { label: '做一份心理测评', to: '/assess' },
  { label: '翻两篇有出处的文章', to: '/articles' },
  { label: '找个人说说话', to: '/chat' }
]
</script>

<template>
  <div class="home-page">
    <section class="page home-container">
      <!-- ── Hero：直接写一句 ─────────────────────────── -->
      <section class="hero-card" aria-label="写一句心愿">
        <div class="hero-copy">
          <p class="hero-eyebrow">
            <span class="live-dot" aria-hidden="true"></span>
            心愿墙 · {{ store.total }} 条
          </p>
          <h1 class="hero-title">写一句，挂上去。</h1>

          <div class="quick-post">
            <mao-text-area
              label="想说的话"
              placeholder="此刻想说点什么，不用留名。"
              rows="2"
              :value="draft"
              @mt-input="setDraft"
            ></mao-text-area>

            <div class="post-row">
              <span class="post-note">
                {{ user ? `会以「${user.name}」的名字挂上去` : '不用登录，会以「匿名」挂上去' }}
              </span>
              <mao-button color="primary" :disabled="!canPost ? '' : undefined" @click="submitWish">
                {{ posting ? '正在挂…' : '挂上去' }}
              </mao-button>
            </div>
            <p v-if="posted" class="post-hint" role="status">挂好了，往下就能看到。</p>
            <p v-else-if="postError" class="post-hint is-error" role="alert">{{ postError }}</p>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="hero-scene" :style="{ backgroundImage: `url(${nightWindow})` }"></div>
          <img class="hero-mascot" :src="mascotMain" alt="" />
        </div>
      </section>

      <div class="home-grid">
        <div class="feed-column">
          <header class="panel-intro">
            <div class="intro-meta">
              <span>{{ store.total }} 条心愿在墙上</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span>此刻 {{ clockLabel }}</span>
            </div>
            <h2 class="intro-title">看看大家说了什么</h2>
            <p class="intro-sub">看到哪句想回，就回一句。</p>
          </header>

          <Transition name="feed-swap" mode="out-in">
            <div class="feed" key="feed">
              <p v-if="store.degraded && visibleWishes.length" class="feed-note">
                完整的心愿墙有点慢，先给你看最新的几条。
              </p>

              <p v-if="store.loading && !visibleWishes.length" class="feed-empty">
                正在把墙上的话取回来……
              </p>

              <div v-else-if="store.error && !visibleWishes.length" class="feed-error" role="alert">
                <p>{{ store.error }}</p>
                <mao-button variant="bordered" size="sm" @click="store.refresh()">
                  再试一次
                </mao-button>
              </div>

              <p v-else-if="!visibleWishes.length" class="feed-empty">
                这一栏还没有人说话，你可以第一个。
              </p>

              <div
                v-for="(wish, index) in visibleWishes"
                :key="wish.id"
                class="feed-item"
                :style="{ '--i': index }"
              >
                <WishCard :wish="wish" />
              </div>
            </div>
          </Transition>

          <mao-button variant="bordered" class="feed-more" @click="router.push('/wishes')">
            看看墙上全部 {{ store.total }} 条
            <mao-icon name="arrow-right" size="16"></mao-icon>
          </mao-button>
        </div>

        <aside class="home-rail" aria-label="更多入口">
          <div class="rail-card">
            <div class="rail-top">
              <span class="rail-kicker">歇一会儿</span>
              <span class="rail-line" aria-hidden="true"></span>
            </div>

            <div class="breath-row">
              <div class="ritual-orb" aria-hidden="true">
                <span class="orb-ring"></span>
                <span class="orb-core"></span>
              </div>
              <div class="breath-copy">
                <h2>跟着圆呼吸</h2>
                <p>吸 4 秒，停 7 秒，呼 8 秒。</p>
              </div>
            </div>

            <mao-button color="primary" block @click="router.push('/breathe')">
              走三轮
            </mao-button>

            <nav class="rail-links">
              <RouterLink v-for="link in railLinks" :key="link.to" :to="link.to">
                <span>{{ link.label }}</span>
                <mao-icon name="arrow-right" size="15"></mao-icon>
              </RouterLink>
            </nav>

            <p class="rail-note">
              如果很难受，可以拨打
              <mao-link href="tel:4001619995">400-161-9995</mao-link>。
            </p>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(300px, 24vw, 360px);
  gap: 40px;
  align-items: start;
  margin-top: 40px;
}

.home-container {
  width: min(100% - 64px, 1320px);
  margin-inline: auto;
}

/* ── Hero ───────────────────────────────── */

.hero-card {
  position: relative;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  align-items: center;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface);
  animation: lyxy-rise 560ms var(--lyxy-ease-out) both;
}

.hero-copy {
  position: relative;
  z-index: 2;
  padding: 36px 8px 36px 40px;
}

.hero-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--mt-muted);
  font-family: var(--mt-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.hero-title {
  margin-top: 14px;
  font-family: var(--mt-font-display);
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
  animation: lyxy-rise 560ms var(--lyxy-ease-out) 60ms both;
}

.quick-post {
  margin-top: 20px;
  animation: lyxy-rise 560ms var(--lyxy-ease-out) 120ms both;
}

.post-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}

.post-row mao-segmented {
  flex: 1 1 260px;
  min-width: 0;
}

.post-note {
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
  line-height: 1.7;
}

.post-hint {
  margin-top: 10px;
  color: var(--mt-sage);
  font-size: var(--mt-fs-xs);
}

.post-hint.is-error {
  color: var(--mt-color-danger);
}

.hero-visual {
  position: relative;
  align-self: stretch;
  min-height: 320px;
}

.hero-scene {
  position: absolute;
  inset: 0;
  background-position: center;
  background-size: cover;
  opacity: 0.85;
  -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 42%);
  mask-image: linear-gradient(to right, transparent 0%, #000 42%);
}

.hero-mascot {
  position: absolute;
  left: 50%;
  bottom: -6px;
  width: clamp(180px, 20vw, 248px);
  transform: translateX(-50%);
}

/* ── 信息流 ───────────────────────────────── */

.feed-column {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.home-rail {
  position: sticky;
  top: calc(var(--app-topbar-height) + 24px);
  display: flex;
  flex-direction: column;
  gap: 26px;
  min-width: 0;
}

.panel-intro {
  padding: 4px 0 22px;
}

.intro-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--mt-sage);
  animation: lyxy-pulse 3.2s var(--lyxy-ease-soft) infinite;
}

.meta-sep {
  opacity: 0.6;
}

.intro-title {
  margin-top: 14px;
  font-family: var(--mt-font-display);
  font-size: clamp(24px, 3.1vw, 32px);
  font-weight: 650;
  line-height: 1.3;
}

.intro-sub {
  max-width: 34em;
  margin-top: 10px;
  color: var(--mt-muted);
  font-size: var(--mt-fs-md);
  line-height: 1.7;
}

.feed {
  display: flex;
  flex-direction: column;
}

.feed-item {
  animation: lyxy-rise 520ms var(--lyxy-ease-out) both;
  animation-delay: calc(var(--i, 0) * 45ms);
}

.feed-item + .feed-item {
  border-top: 1px solid color-mix(in srgb, var(--mt-border) 55%, transparent);
}

.feed-empty {
  padding: 40px 0;
  color: var(--mt-muted);
  text-align: center;
}

.feed-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 24px 0;
  color: var(--mt-muted);
}

.feed-note {
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
}

.feed-more {
  align-self: flex-start;
  margin-top: 22px;
}

.feed-swap-enter-active {
  transition: opacity 260ms var(--lyxy-ease-out) 60ms;
}

.feed-swap-leave-active {
  transition: opacity 120ms var(--lyxy-ease-soft);
}

.feed-swap-enter-from,
.feed-swap-leave-to {
  opacity: 0;
}

/* ── 右栏 ───────────────────────────────── */

.rail-card {
  padding: 20px;
  border: 1px solid color-mix(in srgb, var(--mt-accent) 14%, transparent);
  border-radius: 20px;
  background:
    linear-gradient(
      160deg,
      color-mix(in srgb, var(--mt-accent) 12%, var(--mt-surface)) 0%,
      var(--mt-surface) 62%
    );
  animation: lyxy-rise 560ms var(--lyxy-ease-out) 100ms both;
}

.rail-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.rail-line {
  width: 32px;
  height: 1px;
  background: color-mix(in srgb, var(--mt-muted) 40%, transparent);
}

.breath-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 16px 0;
}

.ritual-orb {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 52px;
  height: 52px;
}

.orb-ring {
  position: absolute;
  inset: 0;
  border: 1px solid color-mix(in srgb, var(--mt-accent) 45%, transparent);
  border-radius: 50%;
  animation: lyxy-breathe 19s var(--lyxy-ease-soft) infinite;
}

.orb-core {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background:
    radial-gradient(
      circle at 34% 28%,
      color-mix(in srgb, var(--mt-on-accent) 46%, var(--mt-accent)) 0%,
      var(--mt-accent) 72%
    );
  box-shadow: 0 0 24px color-mix(in srgb, var(--mt-accent) 32%, transparent);
  opacity: 1;
  animation: lyxy-breathe 19s var(--lyxy-ease-soft) infinite;
}

.breath-copy {
  min-width: 0;
}

.breath-copy h2 {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-lg);
  font-weight: 650;
  line-height: 1.4;
}

.breath-copy p {
  margin-top: 3px;
  color: var(--mt-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
}

.rail-links {
  display: flex;
  flex-direction: column;
  margin-top: 16px;
  padding-top: 6px;
  border-top: 1px solid color-mix(in srgb, var(--mt-border) 55%, transparent);
}

.rail-links a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 2px;
  color: var(--mt-muted);
  font-size: var(--mt-fs-sm);
  transition: color 200ms var(--lyxy-ease-out);
}

.rail-links a:hover {
  color: var(--mt-text);
}

.rail-links mao-icon {
  opacity: 0.45;
  transition:
    opacity 200ms var(--lyxy-ease-out),
    transform 200ms var(--lyxy-ease-out);
}

.rail-links a:hover mao-icon {
  opacity: 1;
  transform: translateX(2px);
}

.rail-note {
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px solid color-mix(in srgb, var(--mt-border) 55%, transparent);
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
  line-height: 1.75;
}

@media (max-width: 1280px) {
  .home-grid {
    grid-template-columns: 1fr;
  }

  .home-rail {
    display: none;
  }

  .home-container {
    width: min(100% - 40px, 920px);
  }
}

@media (max-width: 820px) {
  .hero-card {
    grid-template-columns: 1fr;
  }

  .hero-copy {
    padding: 32px 28px 8px;
  }

  .hero-visual {
    min-height: 240px;
  }

  .hero-scene {
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 30%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 30%);
  }

  .hero-mascot {
    width: 190px;
  }
}

@media (max-width: 640px) {
  .intro-title {
    font-size: 24px;
  }

  .filter-toolbar {
    top: var(--app-topbar-height);
  }

  .home-container {
    width: min(100% - 28px, 920px);
  }

  .post-row {
    align-items: stretch;
  }

  .post-row mao-button {
    width: 100%;
  }
}
</style>
