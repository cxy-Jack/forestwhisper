<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fetchFeed } from '@/api/feed'
import type { FeedItem, FeedPage } from '@/api/feed'
import { ApiError } from '@/api/client'
import { articles } from '@/data/articles'

type FeedMode = FeedPage['mode']

interface StreamItem {
  key: string
  href: string
  label: '文章' | '帖子'
  title: string
  excerpt: string
  authorName: string
  authorUid?: number
  meta: string
  category?: string
  tags?: string[]
  comments?: number
  likes?: number
  views?: number
}

const mode = ref<FeedMode>('recommend')
const contentItems = ref<FeedItem[]>([])
const cursor = ref('')
const loading = ref(false)
const error = ref('')
let requestId = 0

const hasMore = computed(() => !!cursor.value)

const articleItems = computed<StreamItem[]>(() =>
  articles
    .filter((article) => article.kind === 'article')
    .map((article) => ({
      key: `article-${article.id}`,
      href: `/articles/${article.id}`,
      label: '文章',
      title: article.title,
      excerpt: article.digest,
      authorName: article.author || '林影心语',
      meta: `${article.minutes} 分钟`,
      tags: article.tags
    }))
)

const streamItems = computed<StreamItem[]>(() => {
  const posts = contentItems.value.map<StreamItem>((item) => ({
    key: `content-${item.id}`,
    href: `/content/${item.id}`,
    label: item.type === 'article' ? '文章' : '帖子',
    title: item.title,
    excerpt: item.excerpt,
    authorName: item.author.name || '匿名',
    authorUid: item.author.uid || undefined,
    meta: relativeTime(item.created),
    category: item.category?.name,
    comments: item.stats.comments,
    likes: item.stats.likes,
    views: item.stats.views
  }))

  const merged: StreamItem[] = []
  let articleIndex = 0
  for (const post of posts) {
    merged.push(post)
    const article = articleItems.value[articleIndex]
    if (article) {
      merged.push(article)
      articleIndex++
    }
  }
  merged.push(...articleItems.value.slice(articleIndex))
  return merged
})

function relativeTime(seconds: number) {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - seconds)
  if (diff < 60) return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86_400) return `${Math.floor(diff / 3600)} 小时前`
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)} 天前`

  const date = new Date(seconds * 1000)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function avatarTone(item: StreamItem): 'primary' | 'info' | 'success' {
  const tones = ['primary', 'info', 'success'] as const
  const seed = [...item.authorName].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return tones[seed % tones.length]
}

async function load(reset = true) {
  if (!reset && (!cursor.value || loading.value)) return

  const currentRequest = ++requestId
  loading.value = true
  error.value = ''

  try {
    const page = await fetchFeed(mode.value, 20, reset ? '' : cursor.value)
    if (currentRequest !== requestId) return

    const content = page.items.filter((item) => item.kind === 'content')
    contentItems.value = reset ? content : [...contentItems.value, ...content]
    cursor.value = page.next_cursor ?? ''
  } catch (err) {
    if (currentRequest !== requestId) return
    error.value = err instanceof ApiError ? err.message : '内容没有加载出来，再试一次。'
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

function setMode(next: FeedMode) {
  if (mode.value === next) return
  mode.value = next
  cursor.value = ''
  load()
}

onMounted(() => load())
</script>

<template>
  <div class="page home-page">
    <main class="home-feed">
      <header class="stream-toolbar">
        <nav class="mode-switch" role="tablist" aria-label="信息流排序">
          <button
            type="button"
            role="tab"
            :class="{ active: mode === 'recommend' }"
            :aria-selected="mode === 'recommend'"
            @click="setMode('recommend')"
          >
            推荐
          </button>
          <button
            type="button"
            role="tab"
            :class="{ active: mode === 'latest' }"
            :aria-selected="mode === 'latest'"
            @click="setMode('latest')"
          >
            最新
          </button>
        </nav>
      </header>

      <section class="stream" aria-live="polite">
        <div v-if="error" class="feed-feedback">
          <mao-notice tone="danger" title="内容没有加载出来">{{ error }}</mao-notice>
          <mao-button variant="light" size="sm" @click="load()">重新加载</mao-button>
        </div>

        <article v-for="item in streamItems" :key="item.key" class="stream-item">
          <mao-avatar
            :label="(item.authorName || '林').slice(0, 1)"
            :tone="avatarTone(item)"
            size="md"
          ></mao-avatar>

          <div class="stream-body">
            <header class="stream-meta">
              <RouterLink
                v-if="item.authorUid"
                :to="`/user/${item.authorUid}`"
                class="author"
              >
                {{ item.authorName }}
              </RouterLink>
              <strong v-else>{{ item.authorName }}</strong>
              <span class="kind">{{ item.label }}</span>
              <time>{{ item.meta }}</time>
            </header>

            <RouterLink :to="item.href" class="stream-link">
              <h2 v-if="item.title">{{ item.title }}</h2>
              <p>{{ item.excerpt }}</p>
            </RouterLink>

            <footer class="stream-foot">
              <span v-if="item.category">{{ item.category }}</span>
              <span v-for="tag in item.tags?.slice(0, 2)" :key="tag">{{ tag }}</span>
              <span v-if="item.comments">
                <mao-icon name="message-circle" size="14"></mao-icon>
                {{ item.comments }}
              </span>
              <span v-if="item.likes">
                <mao-icon name="heart" size="14"></mao-icon>
                {{ item.likes }}
              </span>
              <span v-if="item.views">
                <mao-icon name="eye" size="14"></mao-icon>
                {{ item.views }}
              </span>
              <RouterLink :to="item.href" class="read-link">查看详情</RouterLink>
            </footer>
          </div>
        </article>

        <div v-if="loading" class="loading-state" aria-live="polite">
          <span class="loading-dot"></span>
          正在加载帖子
        </div>

        <div v-if="hasMore" class="load-more">
          <mao-button variant="light" :disabled="loading ? '' : undefined" @click="load(false)">
            {{ loading ? '加载中…' : '加载更多' }}
          </mao-button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.home-page {
  width: min(100% - 64px, 760px);
  margin-inline: auto;
}

.home-feed {
  min-width: 0;
}

.stream-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}

.mode-switch {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-surface-2);
}

.mode-switch button {
  padding: 7px 14px;
  border: 0;
  border-radius: var(--mt-radius-pill);
  background: transparent;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    color var(--mt-dur-fast) var(--mt-ease);
}

.mode-switch button.active {
  background: var(--mt-surface-1);
  color: var(--mt-text);
}

.mode-switch button:focus-visible {
  outline: 2px solid var(--mt-primary);
  outline-offset: 2px;
}

.stream {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.stream-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 14px;
  padding: 20px 22px;
  border-radius: var(--mt-radius-lg);
  background: var(--mt-surface-1);
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    transform var(--mt-dur-fast) var(--mt-ease);
}

.stream-item:hover {
  background: color-mix(in srgb, var(--mt-primary) 4%, var(--mt-surface-1));
}

.stream-body {
  min-width: 0;
}

.stream-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.stream-meta .author,
.stream-meta strong {
  font-size: var(--mt-fs-sm);
  font-weight: 650;
}

.stream-meta .author:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.kind {
  padding: 2px 7px;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-primary-soft);
  color: var(--mt-primary-text);
  font-size: 10px;
  font-weight: 600;
}

.stream-meta time {
  margin-left: auto;
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.stream-link {
  display: block;
  margin-top: 7px;
}

.stream-link h2 {
  font-family: var(--mt-font);
  font-size: var(--mt-fs-lg);
  font-weight: 650;
  line-height: 1.5;
}

.stream-link p {
  margin-top: 3px;
  color: var(--mt-text);
  font-size: var(--mt-fs-md);
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.stream-link:hover h2 {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.stream-foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 12px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
}

.stream-foot > span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.read-link {
  margin-left: auto;
  color: var(--mt-primary-text);
  font-weight: 600;
}

.read-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.feed-feedback {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.feed-feedback mao-notice {
  width: 100%;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
}

.loading-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mt-primary);
  animation: lyxy-pulse 1.6s var(--lyxy-ease-soft) infinite;
}

.load-more {
  display: flex;
  justify-content: center;
  padding-top: 10px;
}

@media (max-width: 720px) {
  .home-page {
    width: min(100% - 28px, 760px);
  }

  .stream-item {
    padding-inline: 16px;
  }
}
</style>
