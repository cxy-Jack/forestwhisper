<script setup lang="ts">
import { computed, ref } from 'vue'
import ArticleCard from '@/components/ArticleCard.vue'
import { articles } from '@/data/articles'
import { eventValue } from '@/maotaui'
import readingCorner from '@/assets/illustrations/reading-corner.png'

type Tab = 'all' | 'article' | 'book'
const tab = ref<Tab>('all')

const tabs = [
  { value: 'all', label: '全部' },
  { value: 'article', label: '文章' },
  { value: 'book', label: '书籍' }
] as const

const list = computed(() =>
  tab.value === 'all' ? articles : articles.filter((article) => article.kind === tab.value)
)

function setTab(event: Event) {
  tab.value = eventValue(event) as Tab
}
</script>

<template>
  <div class="page container">
    <header class="page-head reading-head">
      <div class="reading-copy">
        <p class="eyebrow">READING / 03</p>
        <h1 class="page-title">阅读与书籍</h1>
        <p class="page-sub">每篇都有出处，文献列在文末。</p>
      </div>
      <div class="reading-art" aria-hidden="true">
        <img :src="readingCorner" alt="" />
      </div>
    </header>

    <mao-segmented label="内容类型" :value="tab" @mt-change="setTab" class="tabs">
      <mao-segment v-for="item in tabs" :key="item.value" :value="item.value">
        {{ item.label }}
      </mao-segment>
    </mao-segmented>

    <div class="article-list stack">
      <ArticleCard v-for="article in list" :key="article.id" :article="article" />
    </div>
  </div>
</template>

<style scoped>
.reading-head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  max-width: none;
  min-height: 180px;
  margin-bottom: 28px;
  padding: 18px 24px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--mt-success) 16%, transparent);
  border-radius: 20px;
  background:
    radial-gradient(
      100% 130% at 88% 20%,
      color-mix(in srgb, var(--mt-success) 14%, transparent) 0%,
      transparent 60%
    ),
    linear-gradient(140deg, var(--mt-surface-1) 0%, var(--mt-surface-2) 100%);
  animation: lyxy-rise 520ms var(--lyxy-ease-out) both;
}

.reading-copy {
  position: relative;
  z-index: 1;
  max-width: 460px;
}

.reading-copy .page-title {
  margin-bottom: 10px;
}

.reading-art {
  position: relative;
  flex: none;
  width: clamp(150px, 22vw, 230px);
  aspect-ratio: 1;
}

.reading-art::before {
  content: '';
  position: absolute;
  inset: 8% 6%;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--mt-primary) 22%, transparent), transparent 70%);
  filter: blur(8px);
}

.reading-art img {
  position: relative;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 16px;
  box-shadow: var(--mt-shadow);
  transform: rotate(3deg);
  transition: transform 400ms var(--lyxy-ease-out);
}

.reading-art:hover img {
  transform: rotate(0deg) scale(1.02);
}

.tabs {
  width: max-content;
  margin-bottom: 20px;
}

.article-list {
  gap: 12px;
}

@media (max-width: 720px) {
  .reading-head {
    flex-direction: column;
    align-items: flex-start;
    padding: 22px;
  }

  .reading-art {
    width: 150px;
    align-self: flex-end;
    margin-top: -48px;
  }
}
</style>
