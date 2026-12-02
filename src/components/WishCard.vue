<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { Wish } from '@/data/types'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'

const props = withDefaults(
  defineProps<{ wish: Wish; compact?: boolean; featured?: boolean }>(),
  { compact: false, featured: false }
)

const store = useWishesStore()
const router = useRouter()
const route = useRoute()
const { user, ready, ensureAuth } = useAuth()

const bumping = ref(false)
const busy = ref(false)

const avatar = computed(() => (props.wish.author || '匿').slice(0, 1))
const tone = computed<'primary' | 'info' | 'success'>(() => {
  const sum = [...(props.wish.author || '匿名')].reduce((total, char) => total + char.charCodeAt(0), 0)
  return (['primary', 'info', 'success'] as const)[sum % 3]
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
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <mao-card
    :transparent="!featured"
    padding="md"
    class="post-card"
    :class="{ 'is-featured': featured }"
  >
    <div class="mt-card-body">
      <article class="post">
        <mao-avatar :label="avatar" :tone="tone" size="md"></mao-avatar>

        <div class="post-main">
          <header class="post-head">
            <RouterLink
              v-if="wish.authorId"
              :to="`/user/${wish.authorId}`"
              class="post-author"
            >
              {{ wish.author || '匿名' }}
            </RouterLink>
            <strong v-else>{{ wish.author || '匿名' }}</strong>
            <time class="post-time">{{ wish.timeLabel }}</time>
          </header>

          <p class="post-body" :class="{ compact }">{{ wish.content }}</p>

          <footer class="post-actions">
            <mao-button
              variant="light"
              size="sm"
              class="action like-action"
              :aria-pressed="wish.liked"
              :aria-label="`抱一下这条心愿，当前 ${wish.likes} 个`"
              :disabled="busy ? '' : undefined"
              @click="like"
            >
              <mao-icon name="heart" size="19" :class="{ 'is-bumping': bumping }"></mao-icon>
              {{ wish.likes }}
            </mao-button>
          </footer>
        </div>
      </article>
    </div>
  </mao-card>
</template>

<style scoped>
.post-card {
  border-radius: var(--mt-radius-xl);
}

.post-card.is-featured {
  border: 1px solid color-mix(in srgb, var(--mt-primary) 13%, var(--mt-border));
  background:
    linear-gradient(
      168deg,
      color-mix(in srgb, var(--mt-primary) 8%, var(--mt-surface-1)) 0%,
      var(--mt-surface-1) 62%
    );
}

.post {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
}

.post-main {
  min-width: 0;
}

.post-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.post-author,
.post-head strong {
  color: var(--mt-text);
  font-size: var(--mt-fs-md);
  font-weight: 600;
  transition: color var(--mt-dur-fast) var(--mt-ease);
}

.post-author:hover {
  color: var(--mt-primary-text);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.post-time {
  margin-left: auto;
  color: var(--mt-text-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

.post-body {
  margin-top: 6px;
  font-family: var(--mt-font-cn);
  font-size: var(--mt-fs-lg);
  font-weight: 400;
  line-height: 1.78;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.post-body.compact {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.post-actions {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 12px;
  color: var(--mt-text-muted);
  line-height: 1;
}

.action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 3px 8px;
  border: 0;
  border-radius: var(--mt-radius-pill);
  background: transparent;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  font-variant-numeric: tabular-nums;
  transition:
    color var(--mt-dur-fast) var(--mt-ease),
    background-color var(--mt-dur-fast) var(--mt-ease);
}

.like-action {
  gap: 4px;
}

.like-action[aria-pressed="true"] {
  color: var(--mt-danger-text);
}

.action:hover {
  color: var(--mt-text);
  background: color-mix(in srgb, var(--mt-text-muted) 14%, transparent);
}

.like-action[aria-pressed="true"]:hover {
  color: var(--mt-danger-text);
  background: color-mix(in srgb, var(--mt-danger-text) 14%, transparent);
}

.is-bumping {
  animation: lyxy-pop 420ms var(--lyxy-ease-out);
}
</style>
