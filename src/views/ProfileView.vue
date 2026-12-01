<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { articles } from '@/data/articles'
import { useAssessStore } from '@/stores/assess'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'
import type { ScaleLevel } from '@/data/types'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const assess = useAssessStore()
const wishStore = useWishesStore()
const { user, ensureAuth, logout } = useAuth()
const router = useRouter()

onMounted(async () => {
  await ensureAuth()
  if (user.value) await wishStore.loadMine()
})

watch(user, (value) => {
  if (value) wishStore.loadMine()
})

const favorites = computed(() => articles.filter((a) => assess.favorites.includes(a.id)))
const joinedLabel = computed(() => formatDate(user.value?.joinedAt))
const contactLabel = computed(() => user.value?.contact || '未填写')

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
}

async function doLogout() {
  await logout()
  router.push('/')
}

const levelTone: Record<ScaleLevel, string> = {
  minimal: 'sage',
  mild: 'accent',
  moderate: 'neutral',
  severe: 'danger'
}
const levelLabel: Record<ScaleLevel, string> = {
  minimal: '平稳',
  mild: '轻度',
  moderate: '中度',
  severe: '需关注'
}
</script>

<template>
  <div class="page container">
    <header class="page-head">
      <p class="eyebrow">MINE / 05</p>
      <h1 class="page-title">我的足迹</h1>
      <p class="page-sub">测评记录留在本机，心愿同步在墙上。</p>
    </header>

    <template v-if="user">
      <!-- 资料卡 -->
      <section class="profile-card">
        <div class="profile-avatar">
          <img :src="mascotMain" alt="" />
        </div>
        <div class="profile-info">
          <div class="profile-name-row">
            <h2>{{ user.name }}</h2>
            <span class="profile-tag">已登录</span>
          </div>
          <dl class="profile-meta">
            <div><dt>账号</dt><dd>{{ user.account }}</dd></div>
            <div><dt>邮箱 / 手机</dt><dd>{{ contactLabel }}</dd></div>
            <div><dt>加入时间</dt><dd>{{ joinedLabel }}</dd></div>
          </dl>
        </div>
        <button class="logout-btn" type="button" @click="doLogout">退出登录</button>
      </section>

      <!-- 数据概览 -->
      <section class="stats" aria-label="数据概览">
        <div class="stat">
          <strong>{{ assess.records.length }}</strong>
          <span>测评记录</span>
        </div>
        <div class="stat">
          <strong>{{ wishStore.myWishes.length }}</strong>
          <span>发布心愿</span>
        </div>
        <div class="stat">
          <strong>{{ favorites.length }}</strong>
          <span>收藏文字</span>
        </div>
      </section>

      <!-- 测评记录 -->
      <mao-card padding="lg" class="section-card">
        <div class="mt-card-body">
          <mao-header level="3" name="测评记录" description="定期回来看看自己的变化。"></mao-header>

          <div v-if="assess.records.length" class="record-list">
            <article v-for="(record, index) in assess.records" :key="index" class="record-row">
              <div>
                <h3>{{ record.scaleName }}</h3>
                <mao-badge :tone="levelTone[record.level]">
                  {{ record.levelTitle }} · {{ levelLabel[record.level] }}
                </mao-badge>
              </div>
              <div class="record-side">
                <strong>{{ record.score }} <small>/ {{ record.maxScore }}</small></strong>
                <span>{{ record.date }}</span>
              </div>
            </article>
          </div>

          <mao-notice v-else tone="blue" title="还没有测评记录">
            做一份小量表，就能在这里看到变化。
          </mao-notice>

          <mao-button
            v-if="!assess.records.length"
            color="primary"
            variant="bordered"
            @click="router.push('/assess')"
          >
            去做一次测评
          </mao-button>
        </div>
      </mao-card>

      <!-- 我发布的心愿 -->
      <mao-card padding="lg" class="section-card">
        <div class="mt-card-body">
          <mao-header level="3" name="我发布的心愿" description="这些是你在这台设备上写下的。"></mao-header>

          <div v-if="wishStore.myWishes.length" class="wish-list">
            <article v-for="wish in wishStore.myWishes" :key="wish.id" class="wish-row">
              <p class="wish-text">{{ wish.content }}</p>
              <div class="wish-meta">
                <mao-badge tone="neutral">心愿</mao-badge>
                <span>{{ wish.timeLabel }}</span>
              </div>
            </article>
          </div>

          <mao-notice v-else tone="blue" title="还没有发过心愿">
            去心愿墙写一句，就会留在这里。
          </mao-notice>

          <mao-button
            v-if="!wishStore.myWishes.length"
            color="primary"
            variant="bordered"
            @click="router.push('/wishes')"
          >
            去写一句
          </mao-button>
        </div>
      </mao-card>

      <!-- 书签 -->
      <mao-card padding="lg" class="section-card">
        <div class="mt-card-body">
          <mao-header level="3" name="收进书签的文字" description="读到触动的文字时，点一下「收进书签」。"></mao-header>

          <div v-if="favorites.length" class="favorite-list">
            <RouterLink
              v-for="article in favorites"
              :key="article.id"
              :to="`/articles/${article.id}`"
              class="favorite-row"
              :aria-label="article.title"
            >
              <mao-badge :tone="article.kind === 'book' ? 'sage' : 'blue'">
                {{ article.kind === 'book' ? '书' : '文' }}
              </mao-badge>
              <span>{{ article.title }}</span>
              <mao-icon name="chevron-right" size="16"></mao-icon>
            </RouterLink>
          </div>

          <mao-notice v-else tone="blue" title="书签还空着">
            去读点什么，把喜欢的文字留在这里。
          </mao-notice>

          <mao-button
            v-if="!favorites.length"
            color="primary"
            variant="bordered"
            @click="router.push('/articles')"
          >
            去读点什么
          </mao-button>
        </div>
      </mao-card>
    </template>

    <mao-notice v-else tone="blue" title="还没登录">
      登录后就能在这里看到自己的记录。
      <RouterLink to="/login">去登录</RouterLink>
    </mao-notice>
  </div>
</template>

<style scoped>
.page-head {
  margin-bottom: 24px;
}

/* ── 资料卡 ───────────────────────────── */

.profile-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface-2);
}

.profile-avatar {
  flex: none;
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface);
}

.profile-avatar img {
  width: 48px;
  height: 48px;
  object-fit: contain;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.profile-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.profile-name-row h2 {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-xl);
  font-weight: 600;
}

.profile-tag {
  padding: 2px 8px;
  border: 1px solid var(--mt-line-strong);
  border-radius: 2px;
  color: var(--mt-muted);
  font-size: 10px;
  letter-spacing: 0.06em;
}

.profile-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin-top: 12px;
}

.profile-meta div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.profile-meta dt {
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
}

.profile-meta dd {
  color: var(--mt-text);
  font-size: var(--mt-fs-sm);
  word-break: break-all;
}

.logout-btn {
  flex: none;
  padding: 8px 14px;
  border: 1px solid var(--mt-border);
  border-radius: 2px;
  background: transparent;
  color: var(--mt-muted);
  font: inherit;
  font-size: var(--mt-fs-xs);
  cursor: pointer;
  transition: border-color var(--mt-dur-fast) var(--mt-ease), color var(--mt-dur-fast) var(--mt-ease);
}

.logout-btn:hover {
  border-color: var(--mt-text);
  color: var(--mt-text);
}

/* ── 数据概览 ─────────────────────────── */

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 18px 0;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface);
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 22px 12px;
}

.stat + .stat {
  border-left: 1px solid var(--mt-border);
}

.stat strong {
  font-family: var(--mt-mono);
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 500;
  line-height: 1;
}

.stat span {
  color: var(--mt-muted);
  font-size: var(--mt-fs-xs);
  letter-spacing: 0.06em;
}

/* ── 列表 ─────────────────────────────── */

.section-card {
  margin-bottom: 18px;
}

.record-list,
.favorite-list,
.wish-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 16px 0;
}

.record-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface-2);
}

.record-row h3 {
  margin-bottom: 7px;
  font-size: var(--mt-fs-lg);
}

.record-side {
  display: flex;
  align-items: baseline;
  gap: 14px;
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
}

.record-side strong {
  font-size: var(--mt-fs-xl);
}

.record-side small {
  color: var(--mt-muted);
}

.wish-row {
  padding: 14px;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface-2);
}

.wish-text {
  font-size: var(--mt-fs-md);
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}

.wish-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
}

.favorite-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface-2);
}

.favorite-row span {
  flex: 1;
  font-family: var(--mt-font-cn);
  font-size: var(--mt-fs-lg);
}

.section-card :deep(mao-notice) {
  margin: 16px 0;
}

@media (max-width: 520px) {
  .profile-card {
    flex-wrap: wrap;
  }

  .logout-btn {
    width: 100%;
  }

  .record-row {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
