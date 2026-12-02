<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { articles } from '@/data/articles'
import { getScale, itemScores, maxOptionValue, dimensionScores } from '@/data/scales'
import { useAssessStore } from '@/stores/assess'
import mascotExpressions from '@/assets/mascot/lanzhu-expressions.png'

const route = useRoute()
const store = useAssessStore()

const scale = computed(() => getScale(route.params.id as string))
const history = computed(() =>
  scale.value ? store.records.filter((record) => record.scaleId === scale.value!.id) : []
)

const latest = computed(() => history.value[0])
const previous = computed(() => history.value[1])

const score = computed(() => {
  const query = Number(route.query.score)
  if (route.query.score !== undefined && Number.isFinite(query)) return query
  return latest.value?.score ?? 0
})

const band = computed(() => {
  if (!scale.value) return null
  return (
    scale.value.bands.find((item) => score.value >= item.min && score.value <= item.max) ??
    scale.value.bands[0]
  )
})

const bandTone = computed(() => {
  switch (band.value?.level) {
    case 'minimal':
      return 'success'
    case 'mild':
      return 'info'
    case 'moderate':
      return 'warning'
    default:
      return 'danger'
  }
})

const bandLabel = computed(() => {
  if (!band.value) return ''
  return band.value.level === 'minimal'
    ? '平稳'
    : band.value.level === 'severe'
      ? '需关注'
      : '需要照顾'
})

const optionMax = computed(() => (scale.value ? maxOptionValue(scale.value) : 3))

/** 得分最高的几条题目：风险量表看困扰，资源量表看长处 */
const topItems = computed(() => {
  const currentScale = scale.value
  const answers = latest.value?.answers
  if (!currentScale || !answers || answers.length !== currentScale.questions.length) return []

  const values = itemScores(currentScale, answers)
  return currentScale.questions
    .map((question, index) => ({ text: question.text, score: values[index] }))
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
})

const itemHeading = computed(() =>
  scale.value?.direction === 'resource' ? '你身上比较稳的地方' : '最常出现的几条'
)

const itemDescription = computed(() =>
  scale.value?.direction === 'resource'
    ? '这几题你给的分最高，是可以继续依靠的部分。'
    : '这几题你给的分最高。它们最值得先被照顾。'
)

/** 各维度得分：让 35 题的结果能拆开看 */
const dimensionRows = computed(() => {
  const currentScale = scale.value
  const answers = latest.value?.answers
  if (!currentScale || !answers || answers.length !== currentScale.questions.length) return []
  return dimensionScores(currentScale, answers)
})

const comparison = computed(() => {
  if (!previous.value || !scale.value) return null
  const diff = score.value - previous.value.score
  const better = scale.value.direction === 'risk' ? diff < 0 : diff > 0

  return {
    diff: Math.abs(diff),
    same: diff === 0,
    better,
    label:
      diff === 0
        ? '和上次一样'
        : `${better ? '往好的方向' : '比上次更吃力'} · ${diff > 0 ? '高' : '低'}了 ${Math.abs(diff)} 分`,
    previousScore: previous.value.score,
    previousDate: previous.value.date
  }
})

function formatDate(value: string) {
  const [, month, day] = value.split('-')
  return `${Number(month)}月${Number(day)}日`
}

const isSevere = computed(
  () => band.value?.level === 'severe' || band.value?.level === 'moderate'
)

// 吉祥物表情：精灵图 2×2，通过 background-position 切换对应情绪
const mascotCaption = computed(() => {
  switch (band.value?.level) {
    case 'minimal':
      return '揽诸为你高兴'
    case 'mild':
      return '揽诸陪着你'
    case 'moderate':
      return '揽诸想抱抱你'
    default:
      return '揽诸在这里'
  }
})
const mascotPos = computed(() => {
  switch (band.value?.level) {
    case 'minimal':
      return '100% 0%' // 右上：开心挥手
    case 'mild':
      return '0% 100%' // 左下：眨眼捧心
    case 'moderate':
      return '0% 0%' // 左上：捧心
    default:
      return '100% 100%' // 右下：打盹
  }
})

const suggestReads = computed(() => {
  if (!band.value) return []
  if (band.value.level === 'minimal') return articles.filter((item) => ['a5', 'b3'].includes(item.id))
  if (band.value.level === 'mild') return articles.filter((item) => ['a1', 'a3'].includes(item.id))
  if (band.value.level === 'moderate') return articles.filter((item) => ['b2', 'a4'].includes(item.id))
  return articles.filter((item) => item.id === 'b1')
})
</script>

<template>
  <div v-if="scale && band" class="page narrow report-page">
    <header class="report-head">
      <div class="report-mascot" :style="{ backgroundImage: `url(${mascotExpressions})`, backgroundPosition: mascotPos }" aria-hidden="true"></div>
      <p class="eyebrow">你的测评结果 · {{ scale.shortName }}</p>
      <h1 class="page-title">{{ band.title }}</h1>
      <p class="page-sub">{{ band.summary }}</p>
      <p class="mascot-caption">{{ mascotCaption }}</p>
    </header>

    <mao-card padding="lg">
      <div class="mt-card-body">
        <div class="score-row">
          <mao-metric label="本次得分" :value="`${score} / ${scale.maxScore}`"></mao-metric>
          <mao-badge :tone="bandTone">{{ bandLabel }}</mao-badge>
        </div>

        <mao-progress :value="score" :max="scale.maxScore" label="得分区间" show-value></mao-progress>

        <ol class="band-list">
          <li
            v-for="item in scale.bands"
            :key="item.min"
            class="band-row"
            :class="{ current: item === band }"
          >
            <span class="band-range">{{ item.min }}–{{ item.max }}</span>
            <span class="band-name">{{ item.title }}</span>
            <span v-if="item === band" class="band-here">你在这里</span>
          </li>
        </ol>

        <div class="trend">
          <template v-if="comparison">
            <span class="trend-label">{{ comparison.label }}</span>
            <span class="trend-note">
              上次 {{ comparison.previousScore }} 分 · {{ formatDate(comparison.previousDate) }}
            </span>
          </template>
          <span v-else class="trend-note">
            这是你第一次做 {{ scale.shortName }}。过段时间再来一次，就能看到变化。
          </span>
        </div>
      </div>
    </mao-card>

    <mao-card v-if="dimensionRows.length" padding="lg">
      <div class="mt-card-body">
        <mao-header
          level="3"
          name="拆开来看"
          description="每个方面单独计分。哪一项更突出，就先照顾哪一项。"
        ></mao-header>

        <ul class="dimension-list">
          <li v-for="row in dimensionRows" :key="row.key" class="dimension-row">
            <div class="dimension-head">
              <span>{{ row.name }}</span>
              <span class="dimension-score">{{ row.score }} / {{ row.max }}</span>
            </div>
            <div
              class="dimension-track"
              :class="{ resource: scale.direction === 'resource' }"
            >
              <span :style="{ width: `${(row.score / row.max) * 100}%` }"></span>
            </div>
          </li>
        </ul>
      </div>
    </mao-card>

    <mao-card v-if="topItems.length" padding="lg">
      <div class="mt-card-body">
        <mao-header level="3" :name="itemHeading" :description="itemDescription"></mao-header>

        <ul class="item-list">
          <li v-for="item in topItems" :key="item.text" class="item-row">
            <span class="item-score">{{ item.score }} / {{ optionMax }}</span>
            <p>{{ item.text }}</p>
          </li>
        </ul>
      </div>
    </mao-card>

    <mao-card padding="lg">
      <div class="mt-card-body">
        <mao-header level="3" name="想对你说"></mao-header>

        <div class="advice">
          <section>
            <h4>可以试试</h4>
            <p>{{ band.suggestion }}</p>
          </section>
          <section>
            <h4>什么时候该找人帮忙</h4>
            <p>{{ band.watch }}</p>
          </section>
        </div>
      </div>
    </mao-card>

    <mao-notice v-if="isSevere" tone="danger" title="如果你此刻很难熬">
      如果现在很难受，可以直接打电话找人。全国 24 小时心理援助热线：
      <mao-link href="tel:4001619995">400-161-9995</mao-link>；北京心理危机研究与干预中心：
      <mao-link href="tel:01082951332">010-82951332</mao-link>。若出现伤害自己的念头，请立即拨打
      120 或前往就近医院急诊。
    </mao-notice>

    <section>
      <mao-header
        level="3"
        name="接下来，可以去这些地方"
        description="选一个现在做起来最轻的动作。"
      ></mao-header>

      <div class="next-grid">
        <RouterLink
          v-for="article in suggestReads"
          :key="article.id"
          :to="`/articles/${article.id}`"
          :aria-label="article.title"
        >
          <mao-card padding="md" hoverable>
            <div class="mt-card-body">
              <mao-badge :tone="article.kind === 'book' ? 'success' : 'info'">
                {{ article.kind === 'book' ? '一本书' : '读一读' }}
              </mao-badge>
              <h2 class="mt-card-header">{{ article.title }}</h2>
            </div>
          </mao-card>
        </RouterLink>
        <RouterLink to="/breathe" aria-label="呼吸与冥想，跟着做几轮">
          <mao-card padding="md" hoverable>
            <div class="mt-card-body">
              <mao-badge tone="primary">练习</mao-badge>
              <h2 class="mt-card-header">呼吸与冥想 · 跟着做几轮</h2>
            </div>
          </mao-card>
        </RouterLink>
        <RouterLink to="/wishes" aria-label="心愿墙，把此刻写下来">
          <mao-card padding="md" hoverable>
            <div class="mt-card-body">
              <mao-badge tone="primary">表达</mao-badge>
              <h2 class="mt-card-header">心愿墙 · 把此刻写下来</h2>
            </div>
          </mao-card>
        </RouterLink>
      </div>
    </section>

    <mao-card padding="md" transparent>
      <div class="mt-card-body">
        <p class="scale-note">{{ scale.scaleNote }}</p>
        <p class="muted">
          这份结果只反映此刻的状态，不是诊断。过段时间可以再做一次。
          <RouterLink to="/assess" class="back-link">回到测评列表</RouterLink>
        </p>
      </div>
    </mao-card>
  </div>
</template>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.report-head {
  padding: 8px 0 12px;
  text-align: center;
}

.report-mascot {
  width: 108px;
  height: 108px;
  margin: 0 auto 18px;
  border-radius: 50%;
  background-repeat: no-repeat;
  background-size: 200% 200%;
  animation: mascot-greet 600ms var(--lyxy-ease-out) 120ms both;
}

@keyframes mascot-greet {
  from {
    opacity: 0;
    transform: scale(0.7) translateY(8px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.mascot-caption {
  margin-top: 10px;
  color: var(--mt-primary);
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-sm);
  letter-spacing: 0.04em;
}

.score-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.band-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 18px;
  padding: 0;
  list-style: none;
}

.band-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 7px 10px;
  border-radius: var(--mt-radius);
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-sm);
  transition: background-color 220ms var(--lyxy-ease-out);
}

.band-row.current {
  color: var(--mt-text);
  background: var(--mt-surface-2);
}

.band-range {
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.band-here {
  color: var(--mt-primary);
  font-size: var(--mt-fs-xs);
}

.trend {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--mt-border) 60%, transparent);
  font-size: var(--mt-fs-sm);
}

.trend-label {
  color: var(--mt-text);
}

.trend-note {
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
}

.item-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.dimension-list {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.dimension-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 5px;
  font-size: var(--mt-fs-sm);
}

.dimension-score {
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
}

.dimension-track {
  height: 5px;
  overflow: hidden;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-surface-2);
}

.dimension-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--mt-primary);
  transform-origin: left center;
  animation: dimension-grow 620ms var(--lyxy-ease-out) both;
}

.dimension-track.resource > span {
  background: var(--mt-success);
}

@keyframes dimension-grow {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.item-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--mt-radius-lg);
  background: var(--mt-surface-2);
}

.item-score {
  flex: none;
  min-width: 44px;
  color: var(--mt-primary);
  font-family: var(--mt-mono);
  font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
  line-height: 1.9;
}

.item-row p {
  line-height: 1.7;
}

.advice {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 14px;
}

.advice h4 {
  margin-bottom: 4px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  font-weight: 550;
  letter-spacing: 0.08em;
}

.advice p {
  line-height: 1.9;
}

.next-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.next-grid h2 {
  margin-top: 10px;
  font-size: var(--mt-fs-lg);
  line-height: 1.5;
}

.scale-note {
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--mt-border) 55%, transparent);
  color: var(--mt-text-faint);
  font-size: var(--mt-fs-xs);
  line-height: 1.7;
}

.back-link {
  color: var(--mt-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 560px) {
  .next-grid {
    grid-template-columns: 1fr;
  }
}
</style>
