<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Wish } from '@/data/types'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'

const props = withDefaults(defineProps<{ wish: Wish; compact?: boolean }>(), { compact: false })

const store = useWishesStore()
const router = useRouter()
const route = useRoute()
const { user, ready, ensureAuth } = useAuth()

const bumping = ref(false)
const busy = ref(false)

const avatar = computed(() => (props.wish.author || '匿').slice(0, 1))
const tone = computed<'accent' | 'sage' | 'blue'>(() => {
  const sum = [...(props.wish.author || '匿名')].reduce((t, c) => t + c.charCodeAt(0), 0)
  return (['sage', 'blue', 'accent'] as const)[sum % 3]
})

async function like() {
  if (busy.value) return
  if (!ready.value) await ensureAuth()
  if (!user.value) {
    router.push({ path: '/login', query: { next: route.fullPath } })
    return
  }
  busy.value = true
  try {
    await store.toggleHug(props.wish.id)
    bumping.value = true
    window.setTimeout(() => (bumping.value = false), 420)
  } catch {
    router.push({ path: '/login', query: { next: route.fullPath } })
  } finally { busy.value = false }
}
</script>

<template>
  <article class="post">
    <mao-avatar :label="avatar" :tone="tone" size="md"></mao-avatar>
    <div class="post-main">
      <header class="post-head">
        <strong>{{ wish.author || '匿名' }}</strong>
        <time class="post-time">{{ wish.timeLabel }}</time>
      </header>
      <p class="post-body" :class="{ compact }">{{ wish.content }}</p>
      <footer class="post-actions">
        <mao-reaction
          :active="wish.liked"
          :count="wish.likes"
          icon="heart"
          color="danger"
          size="sm"
          label="抱一下这条心愿"
          :class="{ 'is-bumping': bumping }"
          @click="like"
        >抱</mao-reaction>
      </footer>
    </div>
  </article>
</template>

<style scoped>
.post {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--mt-space-3);
}
.post-main { min-width: 0; }
.post-head {
  display: flex; align-items: center; flex-wrap: wrap; gap: var(--mt-space-1);
}
.post-head strong { font-size: var(--mt-fs-md); font-weight: 600; }
.post-time {
  margin-left: auto; color: var(--mt-faint);
  font-family: var(--mt-mono); font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
}
.post-body {
  margin-top: var(--mt-space-1);
  font-family: var(--mt-font-cn);
  font-size: var(--mt-fs-lg);
  line-height: var(--mt-lh);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.post-body.compact {
  display: -webkit-box; overflow: hidden;
  -webkit-box-orient: vertical; -webkit-line-clamp: 3;
}
.post-actions {
  display: flex; align-items: center; gap: var(--mt-space-4);
  margin-top: var(--mt-space-3);
  color: var(--mt-muted);
}
.is-bumping { animation: lyxy-pop 420ms var(--mt-ease); }
</style>
