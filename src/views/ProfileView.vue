<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { articles } from '@/data/articles'
import { useAssessStore } from '@/stores/assess'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'
import { ApiError } from '@/api/client'
import { fetchLikedWishes, fetchPublicUser, fetchUserFeed, resolveWishes } from '@/api/profile'
import type { FeedItem, LikedWishTarget, PublicUser } from '@/api/profile'
import type { ApiWish } from '@/api/wishes'
import type { ScaleLevel } from '@/data/types'
import mascotMain from '@/assets/mascot/lanzhu-main.png'
import mascotSleepy from '@/assets/mascot/lanzhu-sleepy.png'

type Tab = 'activity' | 'collections'
type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger'

interface ProfileActivity {
  key: string
  kind: 'wish' | 'content' | 'assess' | 'like'
  title: string
  excerpt: string
  created: number
  badge: string
  tone: Tone
  likes?: number
  views?: number
  comments?: number
  private?: boolean
  to?: string
  linkLabel?: string
}

interface ActivityGroup {
  key: string
  label: string
  items: ProfileActivity[]
}

const route = useRoute()
const router = useRouter()
const assess = useAssessStore()
const { user, ready, ensureAuth } = useAuth()

const tab = ref<Tab>(route.query.tab === 'collections' ? 'collections' : 'activity')
const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const publicUser = ref<PublicUser | null>(null)
const feedItems = ref<FeedItem[]>([])
const feedTruncated = ref(false)
const likedTargets = ref<LikedWishTarget[]>([])
const likedWishes = ref<ApiWish[]>([])

let requestId = 0

const targetUid = computed(() => {
  const raw = route.params.uid
  if (raw === undefined) return null
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return null
  const uid = Number(value)
  return Number.isInteger(uid) && uid > 0 ? uid : 0
})

const validUid = computed(() => targetUid.value !== 0)
const needsLogin = computed(() => targetUid.value === null && ready.value && !user.value)
const waitingForAuth = computed(() => targetUid.value === null && !ready.value)

const isSelf = computed(
  () => !!user.value && (targetUid.value === null || targetUid.value === user.value.uid)
)

const displayUid = computed(() => targetUid.value ?? user.value?.uid ?? null)

const profileError = computed(
  () => !loading.value && !!error.value && !publicUser.value && !isSelf.value
)

const displayName = computed(() => {
  if (isSelf.value && user.value) return user.value.name
  return (
    publicUser.value?.name ||
    feedItems.value[0]?.author.name ||
    (loading.value ? '正在打开主页…' : '这位朋友')
  )
})

const displayInitial = computed(() => (displayName.value || '林').trim().slice(0, 1).toUpperCase())

const avatarTone = computed<'primary' | 'info' | 'success'>(() => {
  const tones = ['primary', 'info', 'success'] as const
  return tones[Math.abs(Number(displayUid.value) || 0) % tones.length]
})

const heroBio = computed(() => publicUser.value?.bio?.trim() || '')

const favoriteArticles = computed(() =>
  articles.filter((article) => assess.favorites.includes(article.id))
)

const collectionCount = computed(() => favoriteArticles.value.length)

const activityLabel = computed(() => '动态')

const collectionsLabel = computed(() => '收藏')

const favoriteDescription = computed(() =>
  favoriteArticles.value.length ? `共 ${favoriteArticles.value.length} 篇` : '还没有收进书签的文字'
)

const levelTone: Record<ScaleLevel, Tone> = {
  minimal: 'success',
  mild: 'info',
  moderate: 'warning',
  severe: 'danger'
}

const activities = computed<ProfileActivity[]>(() => {
  const list: ProfileActivity[] = feedItems.value.map((item) => {
    if (item.kind === 'wish') {
      return {
        key: `wish-${item.id}`,
        kind: 'wish',
        title: '写下一句心愿',
        excerpt: item.excerpt,
        created: item.created,
        badge: '心愿',
        tone: 'success',
        likes: item.stats.likes,
        views: item.stats.views,
        comments: item.stats.comments
      }
    }

    const isArticle = item.type === 'article'
    return {
      key: `content-${item.id}`,
      kind: 'content',
      title: item.title || (isArticle ? '一篇文章' : '一条帖子'),
      excerpt: item.excerpt,
      created: item.created,
      badge: isArticle ? '文章' : '帖子',
      tone: isArticle ? 'info' : 'primary',
      likes: item.stats.likes,
      views: item.stats.views,
      comments: item.stats.comments
    }
  })

  const wishMap = new Map(likedWishes.value.map((wish) => [wish.id, wish]))

  for (const target of likedTargets.value) {
    const wish = wishMap.get(target.id)
    const title = !wish
      ? '赞了一条心愿'
      : wish.authorId === displayUid.value
        ? '赞了自己的心愿'
        : `赞了 ${wish.author || '匿名'} 的心愿`
    list.push({
      key: `like-${target.id}`,
      kind: 'like',
      title,
      excerpt: wish ? wish.content : '这条心愿已经不在墙上了。',
      created: target.created,
      badge: '赞了',
      tone: 'primary',
      likes: wish?.likes
    })
  }

  if (isSelf.value) {
    assess.records.forEach((record, index) => {
      const created = dateToSeconds(record.date)
      if (!created) return
      list.push({
        key: `assess-${record.scaleId}-${record.date}-${index}`,
        kind: 'assess',
        title: `${record.scaleName} 测评`,
        excerpt: `${record.levelTitle} · ${record.score} / ${record.maxScore} 分`,
        created,
        badge: '测评',
        tone: levelTone[record.level],
        private: true,
        to: `/assess/${record.scaleId}/report`,
        linkLabel: '查看报告'
      })
    })
  }

  return list.sort((a, b) => b.created - a.created)
})

const activityGroups = computed<ActivityGroup[]>(() => {
  const groups: ActivityGroup[] = []
  for (const item of activities.value) {
    const key = dayKey(item.created)
    const current = groups[groups.length - 1]
    if (current?.key === key) current.items.push(item)
    else groups.push({ key, label: dayLabel(item.created), items: [item] })
  }
  return groups
})

const stats = computed(() => ({
  footprint: activities.value.length,
  likes: feedItems.value.reduce((total, item) => total + item.stats.likes, 0),
  views: feedItems.value.reduce((total, item) => total + item.stats.views, 0),
  collections: isSelf.value ? collectionCount.value : null
}))

function errorText(err: unknown) {
  return err instanceof ApiError ? err.message : '网络不太顺，稍后再试一次。'
}

function dateToSeconds(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return 0
  return Math.floor(new Date(year, month - 1, day).getTime() / 1000)
}

function dayKey(seconds: number) {
  const date = new Date(seconds * 1000)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function dayLabel(seconds: number) {
  const date = new Date(seconds * 1000)
  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const diffDays = Math.round((startOfToday - startOfDay) / 86_400_000)

  if (diffDays === 0) return '今天'
  if (diffDays === 1) return '昨天'
  if (date.getFullYear() === today.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日`
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

function activityIcon(kind: ProfileActivity['kind']) {
  if (kind === 'wish') return 'heart'
  if (kind === 'like') return 'thumbs-up'
  if (kind === 'assess') return 'clipboard-check'
  return 'file-text'
}

function relativeTime(seconds: number) {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - seconds)
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86_400) return `${Math.floor(diff / 3600)} 小时前`
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)} 天前`

  const date = new Date(seconds * 1000)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

async function load() {
  if (!validUid.value) {
    loading.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  error.value = ''
  notFound.value = false
  publicUser.value = null
  feedItems.value = []
  feedTruncated.value = false
  likedTargets.value = []
  likedWishes.value = []

  await ensureAuth()
  if (currentRequest !== requestId) return

  if (targetUid.value === null && !user.value) {
    loading.value = false
    return
  }

  const uid = targetUid.value && targetUid.value > 0 ? targetUid.value : user.value?.uid
  if (!uid) {
    loading.value = false
    return
  }

  const self = !!user.value && uid === user.value.uid

  if (!self) {
    try {
      publicUser.value = await fetchPublicUser(uid)
    } catch (err) {
      if (currentRequest !== requestId) return
      if (err instanceof ApiError && err.code === 233) {
        notFound.value = true
      } else {
        error.value = errorText(err)
      }
      loading.value = false
      return
    }
  }

  const [feedResult, likedResult] = await Promise.allSettled([
    fetchUserFeed(uid),
    fetchLikedWishes(uid)
  ])

  if (currentRequest !== requestId) return

  if (feedResult.status === 'fulfilled') {
    feedItems.value = feedResult.value.items
    feedTruncated.value = feedResult.value.truncated
  } else {
    error.value = errorText(feedResult.reason)
  }

  if (likedResult.status === 'fulfilled') {
    likedTargets.value = likedResult.value.items
    if (likedResult.value.items.length) {
      try {
        const wishes = await resolveWishes(likedResult.value.items.map((item) => item.id))
        if (currentRequest !== requestId) return
        likedWishes.value = wishes
      } catch {
        likedWishes.value = []
      }
    }
  }

  loading.value = false
}

function setTab(event: Event) {
  const next = eventValue(event)
  tab.value = next === 'collections' ? 'collections' : 'activity'

  const query = { ...route.query }
  if (tab.value === 'collections') query.tab = 'collections'
  else delete query.tab
  router.replace({ query })
}

function goLogin() {
  router.push({ path: '/login', query: { next: route.fullPath } })
}

onMounted(load)

watch(
  () => route.params.uid,
  () => load()
)

watch(
  () => route.query.tab,
  (value) => {
    const next = value === 'collections' ? 'collections' : 'activity'
    if (tab.value !== next) tab.value = next
  }
)
</script>

<template>
  <div class="page container profile-page">
    <mao-notice v-if="!validUid" tone="danger" title="这个主页地址不太对">
      用户编号应该是一串数字。
      <RouterLink to="/" class="inline-link">回首页</RouterLink>
    </mao-notice>

    <section v-else-if="waitingForAuth" class="loading-state" aria-live="polite">
      <span class="loading-dot" aria-hidden="true"></span>
      正在打开主页……
    </section>

    <section v-else-if="needsLogin" class="login-state">
      <img :src="mascotMain" alt="" />
      <h1>登录后，这里就是你的主页</h1>
      <p>动态、收藏和测评记录都会在这里收好。</p>
      <mao-button color="primary" @click="goLogin">去登录</mao-button>
    </section>

    <section v-else-if="notFound" class="login-state">
      <img :src="mascotSleepy" alt="" />
      <h1>没有找到这位朋友</h1>
      <p>用户编号 {{ displayUid }} 不存在。</p>
      <mao-button color="primary" variant="bordered" @click="router.push('/')">
        回首页
      </mao-button>
    </section>

    <section v-else-if="profileError" class="login-state">
      <img :src="mascotSleepy" alt="" />
      <h1>主页没打开</h1>
      <p>{{ error }}</p>
      <mao-button color="primary" variant="bordered" @click="load">
        再试一次
      </mao-button>
    </section>

    <template v-else>
      <div class="profile-layout">
      <mao-card bordered padding="lg" class="profile-hero" :class="{ 'is-self': isSelf }">
        <div class="hero-top">
          <mao-avatar
            class="hero-avatar"
            :label="displayInitial"
            :tone="avatarTone"
            size="lg"
          ></mao-avatar>

          <div class="hero-identity">
            <div class="hero-name-row">
              <h1>{{ displayName }}</h1>
              <mao-badge v-if="isSelf" tone="primary">我的主页</mao-badge>
            </div>
            <p class="hero-meta">
              <span class="mono">UID {{ displayUid }}</span>
            </p>
          </div>
        </div>

        <p v-if="heroBio" class="hero-bio">{{ heroBio }}</p>

        <div class="hero-stats">
          <mao-metric label="足迹" :value="stats.footprint"></mao-metric>
          <mao-metric label="获赞" :value="stats.likes"></mao-metric>
          <mao-metric label="浏览" :value="stats.views"></mao-metric>
          <mao-metric
            v-if="stats.collections !== null"
            label="收藏"
            :value="stats.collections"
          ></mao-metric>
        </div>
      </mao-card>

      <div class="profile-content">
      <div class="profile-toolbar">
        <mao-segmented label="主页内容" :value="tab" @mt-change="setTab">
          <mao-segment value="activity">{{ activityLabel }}</mao-segment>
          <mao-segment value="collections">{{ collectionsLabel }}</mao-segment>
        </mao-segmented>
      </div>

      <section v-if="tab === 'activity'" class="profile-panel" aria-live="polite">
        <div v-if="loading" class="skeleton-list">
          <div v-for="n in 3" :key="n" class="skeleton-row">
            <span class="skeleton-avatar" aria-hidden="true"></span>
            <div class="skeleton-lines" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>

        <mao-notice v-else-if="error" tone="danger" title="动态没取回来">
          <p>{{ error }}</p>
          <mao-button variant="bordered" size="sm" class="retry" @click="load">
            再试一次
          </mao-button>
        </mao-notice>

        <template v-else>
          <div v-if="activities.length" class="timeline">
            <section v-for="group in activityGroups" :key="group.key" class="timeline-group">
              <h2 class="timeline-day">{{ group.label }}</h2>

              <article
                v-for="item in group.items"
                :key="item.key"
                class="activity-row"
                :class="`is-${item.kind}`"
              >
                <span class="activity-dot" aria-hidden="true">
                  <mao-icon :name="activityIcon(item.kind)" size="15"></mao-icon>
                </span>

                <div class="activity-card">
                  <header class="activity-head">
                    <mao-badge :tone="item.tone">{{ item.badge }}</mao-badge>
                    <mao-badge v-if="item.private" tone="neutral">仅自己可见</mao-badge>
                    <time>{{ relativeTime(item.created) }}</time>
                  </header>

                  <h3>{{ item.title }}</h3>
                  <p class="activity-excerpt">{{ item.excerpt }}</p>

                  <footer class="activity-foot">
                    <span v-if="item.likes != null">
                      <mao-icon name="heart" size="14"></mao-icon>
                      {{ item.likes }}
                    </span>
                    <span v-if="item.views">
                      <mao-icon name="eye" size="14"></mao-icon>
                      {{ item.views }}
                    </span>
                    <span v-if="item.comments">
                      <mao-icon name="message-circle" size="14"></mao-icon>
                      {{ item.comments }}
                    </span>
                    <RouterLink v-if="item.to" :to="item.to" class="activity-link">
                      {{ item.linkLabel || '查看' }}
                      <mao-icon name="arrow-right" size="14"></mao-icon>
                    </RouterLink>
                  </footer>
                </div>
              </article>
            </section>
          </div>

          <div v-else class="empty-state">
            <img :src="mascotSleepy" alt="" />
            <h2>还没有公开动态</h2>
            <p v-if="isSelf">去心愿墙写一句，或者发布一篇文章。</p>
            <p v-else>等这位朋友写下一点什么。</p>
            <mao-button
              v-if="isSelf"
              color="primary"
              variant="bordered"
              @click="router.push('/wishes')"
            >
              去心愿墙
            </mao-button>
          </div>

          <p v-if="feedTruncated" class="panel-note">这里只展示最近一段时间的公开动态。</p>
        </template>
      </section>

      <section v-else class="profile-panel" aria-live="polite">
        <template v-if="isSelf">
          <section class="collection-block">
            <mao-header
              level="3"
              name="收进书签的文字"
              :description="favoriteDescription"
            ></mao-header>

            <div v-if="favoriteArticles.length" class="bookmark-list">
              <RouterLink
                v-for="article in favoriteArticles"
                :key="article.id"
                :to="`/articles/${article.id}`"
                class="bookmark-row"
              >
                <mao-badge :tone="article.kind === 'book' ? 'success' : 'info'">
                  {{ article.kind === 'book' ? '书' : '文' }}
                </mao-badge>
                <span class="bookmark-copy">
                  <strong>{{ article.title }}</strong>
                  <small>{{ article.digest }}</small>
                </span>
                <mao-icon name="chevron-right" size="16"></mao-icon>
              </RouterLink>
            </div>

            <div v-else class="empty-state">
              <img :src="mascotSleepy" alt="" />
              <h2>书签还空着</h2>
              <p>读到触动的文字时，点一下「收进书签」。</p>
              <mao-button
                color="primary"
                variant="bordered"
                @click="router.push('/articles')"
              >
                去读点什么
              </mao-button>
            </div>
          </section>

          <mao-notice tone="info" title="书签留在这台设备上">
            收进书签的文字不会离开这台设备。
          </mao-notice>
        </template>

        <div v-else class="empty-state locked">
          <mao-icon name="lock" size="28"></mao-icon>
          <h2>收藏是私人的</h2>
          <p>只有本人登录后，才能看到收藏的文字。</p>
          <mao-button
            v-if="!user"
            color="primary"
            variant="bordered"
            @click="goLogin"
          >
            登录看自己的收藏
          </mao-button>
          <mao-button
            v-else
            variant="bordered"
            @click="router.push(`/user/${user.uid}`)"
          >
            回我的主页
          </mao-button>
        </div>
      </section>
      </div>
      </div>
    </template>
  </div>
</template>

<style>
body:has(.profile-page) #app::before {
  display: none;
}
</style>

<style scoped>
.profile-page {
  width: min(100% - 64px, 1040px);
}

.inline-link {
  color: var(--mt-primary-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ── 等待 / 登录 ───────────────────────── */

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 320px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
}

.loading-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--mt-primary);
  animation: lyxy-pulse 1.6s var(--lyxy-ease-soft) infinite;
}

.login-state {
  width: min(100%, 540px);
  margin: 48px auto;
  padding: 44px 28px;
  border: 1px solid var(--mt-border);
  border-radius: 20px;
  background: var(--mt-surface-1);
  text-align: center;
  animation: lyxy-rise 480ms var(--lyxy-ease-out) both;
}

.login-state img {
  width: 112px;
  height: 112px;
  object-fit: contain;
  animation: profile-float 5s var(--lyxy-ease-soft) infinite;
}

.login-state h1 {
  margin-top: 14px;
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-xl);
  font-weight: 650;
}

.login-state p {
  margin: 8px 0 20px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  line-height: 1.8;
}

/* ── 主页头部 ─────────────────────────── */

.profile-hero {
  position: relative;
  overflow: hidden;
  padding: 30px 30px 0;
  border: 1px solid color-mix(in srgb, var(--mt-primary) 15%, var(--mt-border));
  border-radius: 20px;
  background:
    radial-gradient(
      110% 140% at 88% -12%,
      color-mix(in srgb, var(--mt-primary) 18%, transparent) 0%,
      transparent 62%
    ),
    linear-gradient(150deg, var(--mt-surface-1) 0%, var(--mt-surface-1) 54%, var(--mt-surface-2) 100%);
  animation: lyxy-rise 520ms var(--lyxy-ease-out) both;
}

.profile-hero.is-self {
  border-color: color-mix(in srgb, var(--mt-primary) 24%, var(--mt-border));
}

.hero-top {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  gap: 18px;
}

.hero-avatar {
  flex: none;
  width: 76px;
  height: 76px;
  border: 1px solid color-mix(in srgb, var(--mt-primary) 26%, transparent);
  font-size: 30px;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--mt-primary) 8%, transparent);
}

.hero-identity {
  flex: 1;
  min-width: 0;
}

.hero-name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.hero-name-row h1 {
  font-family: var(--mt-font-display);
  font-size: clamp(26px, 4vw, 38px);
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.hero-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 8px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
}

.hero-meta .mono {
  color: var(--mt-text-faint);
  letter-spacing: 0.04em;
}

.meta-sep {
  color: var(--mt-text-faint);
  opacity: 0.6;
}

.hero-actions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 8px;
}

.hero-bio {
  position: relative;
  z-index: 1;
  max-width: 62ch;
  margin-top: 18px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-md);
  line-height: 1.8;
}

.hero-stats {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  margin: 24px -30px 0;
  border-top: 1px solid color-mix(in srgb, var(--mt-primary) 12%, var(--mt-border));
  background: color-mix(in srgb, var(--mt-surface-1) 52%, transparent);
}

.hero-stats > div {
  padding: 16px 24px;
}

.hero-stats > div + div {
  border-left: 1px solid color-mix(in srgb, var(--mt-primary) 12%, var(--mt-border));
}

.hero-stats dt {
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
  letter-spacing: 0.06em;
}

.hero-stats dd {
  margin-top: 4px;
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-2xl);
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

/* ── 选项卡 ───────────────────────────── */

.profile-toolbar {
  position: sticky;
  top: calc(var(--app-topbar-height) + 4px);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin: 18px 0 14px;
  padding: 10px 0;
  background: color-mix(in srgb, var(--mt-bg) 88%, transparent);
  backdrop-filter: blur(12px);
}

.toolbar-note {
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
}

/* ── 动态时间线 ───────────────────────── */

.profile-panel {
  min-height: 220px;
}

.timeline-group + .timeline-group {
  margin-top: 18px;
}

.timeline-day {
  margin: 0 0 10px 22px;
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.08em;
}

.activity-row {
  position: relative;
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr);
  gap: 12px;
  padding-bottom: 12px;
}

.activity-row::before {
  content: "";
  position: absolute;
  top: 18px;
  bottom: -12px;
  left: 12px;
  width: 1px;
  background: color-mix(in srgb, var(--mt-border) 85%, transparent);
}

.timeline-group .activity-row:last-child::before {
  display: none;
}

.activity-dot {
  position: relative;
  z-index: 1;
  width: 9px;
  height: 9px;
  margin: 17px auto 0;
  border-radius: 50%;
  background: var(--mt-primary);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--mt-primary) 12%, transparent);
}

.activity-row.is-wish .activity-dot {
  background: var(--mt-success);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--mt-success) 14%, transparent);
}

.activity-row.is-content .activity-dot {
  background: var(--mt-info);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--mt-info) 14%, transparent);
}

.activity-row.is-like .activity-dot {
  background: var(--mt-danger);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--mt-danger) 14%, transparent);
}

.activity-card {
  padding: 14px 16px;
  border: 1px solid var(--mt-border);
  border-radius: 14px;
  background: var(--mt-surface-1);
  transition:
    border-color var(--mt-dur-fast) var(--mt-ease),
    background-color var(--mt-dur-fast) var(--mt-ease);
}

.activity-card:hover {
  border-color: color-mix(in srgb, var(--mt-primary) 24%, var(--mt-border));
  background: color-mix(in srgb, var(--mt-primary) 3%, var(--mt-surface-1));
}

.activity-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.activity-head time {
  margin-left: auto;
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.activity-card h3 {
  margin-top: 10px;
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-lg);
  font-weight: 650;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.activity-excerpt {
  display: -webkit-box;
  margin-top: 6px;
  overflow: hidden;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-md);
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}

.activity-foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 12px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
}

.activity-foot span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.activity-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  color: var(--mt-primary-text);
  font-size: var(--mt-fs-xs);
}

.activity-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* ── 空状态 / 骨架 ─────────────────────── */

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 20px;
  border: 1px dashed var(--mt-border);
  border-radius: 18px;
  background: color-mix(in srgb, var(--mt-surface-1) 58%, transparent);
  text-align: center;
}

.empty-state img {
  width: 96px;
  height: 96px;
  object-fit: contain;
  animation: profile-float 5s var(--lyxy-ease-soft) infinite;
}

.empty-state h2 {
  margin-top: 12px;
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-xl);
  font-weight: 650;
}

.empty-state p {
  max-width: 36ch;
  margin: 6px 0 16px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  line-height: 1.75;
}

.empty-state.locked {
  border-style: solid;
}

.empty-state.locked mao-icon {
  color: var(--mt-text-faint);
}

.skeleton-row {
  display: flex;
  gap: 14px;
  padding: 16px;
  border: 1px solid var(--mt-border);
  border-radius: 14px;
  background: var(--mt-surface-1);
}

.skeleton-row + .skeleton-row {
  margin-top: 10px;
}

.skeleton-avatar {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--mt-surface-2);
  animation: lyxy-pulse 1.6s var(--lyxy-ease-soft) infinite;
}

.skeleton-lines {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
}

.skeleton-lines span {
  height: 10px;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-surface-2);
  animation: lyxy-pulse 1.6s var(--lyxy-ease-soft) infinite;
}

.skeleton-lines span:nth-child(1) {
  width: 34%;
}

.skeleton-lines span:nth-child(2) {
  width: 82%;
}

.skeleton-lines span:nth-child(3) {
  width: 58%;
}

.panel-note {
  margin-top: 16px;
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
  text-align: center;
}

.retry {
  margin-top: 10px;
}

/* ── 收藏 ─────────────────────────────── */

.collection-block {
  padding-bottom: 22px;
}

.collection-block :deep(mao-header) {
  margin-bottom: 12px;
}

.bookmark-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bookmark-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--mt-border);
  border-radius: 14px;
  background: var(--mt-surface-1);
  transition:
    border-color var(--mt-dur-fast) var(--mt-ease),
    background-color var(--mt-dur-fast) var(--mt-ease);
}

.bookmark-row:hover {
  border-color: color-mix(in srgb, var(--mt-primary) 26%, var(--mt-border));
  background: color-mix(in srgb, var(--mt-primary) 3%, var(--mt-surface-1));
}

.bookmark-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bookmark-copy strong {
  font-family: var(--mt-font-cn);
  font-size: var(--mt-fs-lg);
  font-weight: 600;
}

.bookmark-copy small {
  display: -webkit-box;
  overflow: hidden;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

/* ── 响应式 ───────────────────────────── */

@keyframes profile-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-7px);
  }
}

@media (max-width: 720px) {
  .profile-page {
    width: min(100% - 32px, 1040px);
  }

  .profile-hero {
    padding: 22px 18px 0;
    border-radius: 16px;
  }

  .hero-top {
    flex-wrap: wrap;
  }

  .hero-identity {
    flex: 1 1 60%;
  }

  .hero-actions {
    width: 100%;
  }

  .hero-actions mao-button {
    flex: 1;
  }

  .hero-stats {
    grid-template-columns: repeat(2, 1fr);
    margin-inline: -18px;
  }

  .hero-stats > div {
    padding: 14px 18px;
  }

  .hero-stats > div:nth-child(odd) {
    border-left: 0;
  }

  .hero-stats > div:nth-child(n + 3) {
    border-top: 1px solid color-mix(in srgb, var(--mt-primary) 12%, var(--mt-border));
  }
}

@media (max-width: 560px) {
  .profile-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .profile-toolbar mao-segmented {
    width: 100%;
  }

  .hero-avatar {
    width: 62px;
    height: 62px;
    font-size: 24px;
  }

  .activity-head time {
    margin-left: 0;
  }
}

.profile-page {
  width: min(100% - 64px, 1120px);
}

.profile-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
}

.profile-hero {
  position: sticky;
  top: calc(var(--app-topbar-height) + 24px);
  overflow: visible;
  padding: 24px;
  border-color: var(--mt-border);
  border-radius: var(--mt-radius);
  background: var(--mt-surface-1);
  animation: none;
}

.profile-hero.is-self {
  border-color: var(--mt-border);
}

.hero-top {
  flex-direction: column;
  gap: 16px;
}

.hero-avatar {
  width: 76px;
  height: 76px;
  border: 0;
  box-shadow: none;
}

.hero-name-row h1 {
  font-size: 26px;
}

.hero-meta {
  margin-top: 6px;
  gap: 5px;
}

.hero-actions {
  width: 100%;
  margin-top: 18px;
}

.hero-actions > * {
  flex: 1;
}

.hero-bio {
  max-width: none;
  margin-top: 16px;
  font-size: var(--mt-fs-sm);
  line-height: 1.7;
}

.hero-stats {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin: 20px -24px -24px;
  border-color: var(--mt-border);
  background: transparent;
}

.hero-stats > div {
  padding: 14px 24px;
}

.hero-stats > div + div {
  border-color: var(--mt-border);
}

.hero-stats > div:nth-child(odd) {
  border-left: 0;
}

.hero-stats > div:nth-child(n + 3) {
  border-top: 1px solid var(--mt-border);
}

.hero-stats dd {
  font-size: var(--mt-fs-xl);
  font-weight: 600;
}

.profile-content {
  min-width: 0;
}

.profile-toolbar {
  margin: 0 0 12px;
  padding: 8px 0;
  background: var(--mt-bg);
}

.activity-day h2 {
  margin: 26px 0 2px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
}

.activity-day:first-child h2 {
  margin-top: 6px;
}

.activity-row {
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--mt-border);
}

.activity-day h2 + .activity-row {
  border-top: 0;
}

.activity-row::before {
  display: none;
}

.activity-dot {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  margin: 1px 0 0;
  border-radius: 8px;
  color: var(--mt-primary-text);
  background: var(--mt-primary-soft);
  box-shadow: none;
}

.activity-row.is-wish .activity-dot {
  color: var(--mt-success);
  background: var(--mt-success-soft);
  box-shadow: none;
}

.activity-row.is-content .activity-dot {
  color: var(--mt-info);
  background: var(--mt-info-soft);
  box-shadow: none;
}

.activity-row.is-like .activity-dot {
  color: var(--mt-danger-text);
  background: var(--mt-danger-soft);
  box-shadow: none;
}

.activity-card {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.activity-card:hover {
  border-color: transparent;
  background: transparent;
}

.activity-card h3 {
  margin-top: 5px;
  font-family: var(--mt-font-cn);
  font-size: var(--mt-fs-md);
  font-weight: 600;
  line-height: 1.6;
}

.activity-excerpt {
  margin-top: 3px;
  font-size: var(--mt-fs-sm);
  line-height: 1.7;
  -webkit-line-clamp: 3;
}

.activity-foot {
  margin-top: 8px;
}

.bookmark-list {
  gap: 0;
  border-top: 1px solid var(--mt-border);
}

.bookmark-row {
  padding: 14px 4px;
  border: 0;
  border-bottom: 1px solid var(--mt-border);
  border-radius: 0;
  background: transparent;
}

.bookmark-row:hover {
  border-color: var(--mt-border);
  background: transparent;
}

.login-state,
.login-state img,
.empty-state img {
  animation: none;
}

@media (max-width: 820px) {
  .profile-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .profile-hero {
    position: static;
  }

  .hero-top {
    flex-direction: row;
  }

  .hero-actions {
    margin-top: 0;
  }

  .hero-bio {
    margin-top: 14px;
  }
}

@media (max-width: 560px) {
  .profile-page {
    width: min(100% - 32px, 1120px);
  }

  .profile-hero {
    padding: 20px;
  }

  .hero-top {
    flex-wrap: wrap;
  }

  .hero-avatar {
    width: 62px;
    height: 62px;
  }

  .hero-actions > * {
    min-width: 130px;
  }

  .hero-stats {
    margin: 18px -20px -20px;
  }

  .hero-stats > div {
    padding: 12px 20px;
  }
}

.profile-page {
  width: min(100% - 64px, 960px);
}

.profile-layout {
  display: flex;
  flex-direction: column;
  gap: 24px;
  align-items: stretch;
}

.profile-hero {
  position: static;
  padding: 24px;
  overflow: hidden;
  border-color: var(--mt-border);
  border-radius: var(--mt-radius-xl);
  background: var(--mt-surface-1);
}

.hero-top {
  flex-direction: row;
  align-items: center;
  gap: 16px;
}

.hero-avatar {
  width: 56px;
  height: 56px;
  font-size: var(--mt-fs-xl);
}

.hero-name-row h1 {
  font-size: var(--mt-fs-2xl);
}

.hero-actions {
  width: auto;
  margin: 0 0 0 auto;
}

.hero-actions > * {
  flex: none;
}

.hero-bio {
  max-width: 68ch;
  margin-top: 18px;
}

.hero-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--mt-space-2);
  margin: 20px 0 0;
  border: 0;
  background: transparent;
}

.hero-stats > * {
  min-width: 0;
  padding: 12px 16px;
  border: 0;
  border-radius: var(--mt-radius-sm);
  background: var(--mt-bg);
}

.profile-toolbar {
  position: static;
  margin: 0 0 12px;
  padding: 0;
  border: 0;
  background: transparent;
  backdrop-filter: none;
}

.activity-day {
  position: relative;
}

.activity-day::before {
  content: "";
  position: absolute;
  top: 31px;
  bottom: 18px;
  left: 15px;
  width: 1px;
  background: color-mix(in srgb, var(--mt-text-muted) 34%, var(--mt-bg));
}

.activity-day h2,
.activity-day:first-child h2 {
  margin: 20px 0 8px 44px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
}

.activity-row {
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 12px;
  padding: 8px 0 16px;
  border: 0;
}

.activity-dot {
  position: relative;
  z-index: 1;
}

.activity-card {
  padding: 2px 0 0;
  border: 0;
  background: transparent;
}

.bookmark-list {
  gap: var(--mt-space-2);
  border: 0;
}

.bookmark-row {
  padding: 12px;
  border: 1px solid var(--mt-border);
  border-radius: var(--mt-radius-sm);
  background: var(--mt-surface-1);
}

.empty-state {
  padding: 28px 16px;
  border: 0;
  background: transparent;
}

.empty-state img {
  width: 64px;
  height: 64px;
}

.empty-state h2 {
  margin-top: 10px;
  font-family: var(--mt-font);
  font-size: var(--mt-fs-md);
}

.empty-state p {
  margin-bottom: 14px;
}

@media (max-width: 720px) {
  .profile-page {
    width: min(100% - 32px, 960px);
  }

  .hero-top {
    flex-wrap: wrap;
  }

  .hero-identity {
    flex: 1 1 55%;
  }

  .hero-actions {
    width: 100%;
    margin: 0;
  }

  .hero-actions > * {
    flex: 1;
  }

  .hero-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 480px) {
  .profile-hero {
    padding: 20px;
  }

  .hero-stats > * {
    padding: 10px 12px;
  }
}
</style>
