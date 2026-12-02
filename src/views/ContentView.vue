<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { fetchContent } from '@/api/contents'
import type { ContentDetail } from '@/api/contents'
import { ApiError } from '@/api/client'

const route = useRoute()
const router = useRouter()
const content = ref<ContentDetail | null>(null)
const loading = ref(true)
const error = ref('')
let requestId = 0

const isArticle = computed(() => content.value?.type === 'article')
const paragraphs = computed(() =>
  (content.value?.text ?? '')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
)
const publishedAt = computed(() => {
  if (!content.value) return ''
  const date = new Date(content.value.created * 1000)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
})

async function load() {
  const cid = Number(route.params.id)
  if (!Number.isInteger(cid) || cid < 1) {
    error.value = '内容编号无效。'
    loading.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  error.value = ''
  content.value = null

  try {
    const result = await fetchContent(cid)
    if (currentRequest === requestId) content.value = result
  } catch (err) {
    if (currentRequest !== requestId) return
    error.value = err instanceof ApiError ? err.message : '内容没有加载出来，再试一次。'
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<template>
  <div class="page content-page">
    <mao-button variant="light" size="sm" class="back" @click="router.push('/')">
      返回首页
    </mao-button>

    <section v-if="loading" class="content-loading" aria-live="polite">
      <span></span>
      正在打开内容……
    </section>

    <section v-else-if="error" class="content-state">
      <mao-notice class="content-notice" tone="danger" title="内容没有打开">
        {{ error }}
      </mao-notice>
      <mao-button color="primary" variant="bordered" @click="load">再试一次</mao-button>
    </section>

    <article v-else-if="content" class="content-sheet">
      <header class="content-head">
        <mao-badge :tone="isArticle ? 'info' : 'primary'">
          {{ isArticle ? '文章' : '帖子' }}
        </mao-badge>
        <h1>{{ content.title || (isArticle ? '一篇文章' : '一条帖子') }}</h1>

        <div class="content-meta">
          <RouterLink
            v-if="content.author?.uid"
            :to="`/user/${content.author.uid}`"
            class="author"
          >
            {{ content.author.name }}
          </RouterLink>
          <span v-else>匿名</span>
          <span>{{ publishedAt }}</span>
          <RouterLink v-if="content.category" to="/">
            {{ content.category.name }}
          </RouterLink>
          <span>{{ content.views }} 次浏览</span>
          <span v-if="content.comments_num">{{ content.comments_num }} 条回复</span>
        </div>
      </header>

      <div class="content-body">
        <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
      </div>

      <footer class="content-foot">
        <div v-if="content.tags?.length" class="tags">
          <mao-badge v-for="tag in content.tags" :key="tag.id" tone="neutral">
            {{ tag.name }}
          </mao-badge>
        </div>
        <RouterLink to="/articles" class="more-reading">继续阅读</RouterLink>
      </footer>
    </article>
  </div>
</template>

<style scoped>
.content-page {
  width: min(100% - 40px, 760px);
  margin-inline: auto;
}

.back {
  margin-bottom: 18px;
}

.content-loading,
.content-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  min-height: 280px;
  padding: 40px 0;
  color: var(--mt-text-muted);
}

.content-loading {
  flex-direction: row;
  align-items: center;
}

.content-loading span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--mt-primary);
  animation: lyxy-pulse 1.6s var(--lyxy-ease-soft) infinite;
}

.content-state h1 {
  font-family: var(--mt-font);
  font-size: var(--mt-fs-xl);
}

.content-notice {
  width: 100%;
}

.content-sheet {
  padding: 34px;
  border: 1px solid var(--mt-border);
  border-radius: var(--mt-radius-xl);
  background: var(--mt-surface-1);
}

.content-head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding-bottom: 26px;
  border-bottom: 1px solid var(--mt-border);
}

.content-head h1 {
  font-family: var(--mt-font);
  font-size: clamp(28px, 5vw, 44px);
  font-weight: 650;
  line-height: 1.35;
  letter-spacing: -0.02em;
}

.content-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 14px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
}

.content-meta .author {
  color: var(--mt-text);
  font-weight: 600;
}

.content-meta .author:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.content-body {
  padding: 28px 0;
  font-family: var(--mt-font-cn);
  font-size: 18px;
  line-height: 2;
}

.content-body p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.content-body p + p {
  margin-top: 20px;
}

.content-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding-top: 20px;
  border-top: 1px solid var(--mt-border);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.more-reading {
  color: var(--mt-primary-text);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
}

.more-reading:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 640px) {
  .content-page {
    width: min(100% - 28px, 760px);
  }

  .content-sheet {
    padding: 22px 18px;
  }

  .content-body {
    font-size: 17px;
    line-height: 1.95;
  }
}
</style>
