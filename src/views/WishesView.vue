<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import WishCard from '@/components/WishCard.vue'
import { useWishesStore } from '@/stores/wishes'
import { useAuth } from '@/composables/useAuth'
import { eventValue } from '@/maotaui'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const store = useWishesStore()
const { user, ready, ensureAuth } = useAuth()

const draft = ref('')
const posted = ref(false)
const posting = ref(false)
const error = ref('')

const canPost = computed(() => draft.value.trim().length >= 2 && !posting.value)

function setDraft(event: Event) {
  draft.value = eventValue(event).slice(0, 200)
  error.value = ''
}

async function submit() {
  if (!canPost.value) return
  if (!ready.value) await ensureAuth()

  posting.value = true
  error.value = ''
  try {
    await store.addWish(draft.value.trim(), user.value?.name || '匿名')
    draft.value = ''
    posted.value = true
    window.setTimeout(() => (posted.value = false), 3600)
  } catch {
    error.value = '没挂上去，检查一下网络，再试一次。'
  } finally {
    posting.value = false
  }
}

onMounted(() => {
  ensureAuth()
  store.ensureLoaded()
})
</script>

<template>
  <div class="page container">
    <header class="page-head wishes-head">
      <div>
        <p class="eyebrow">WISH WALL / 01</p>
        <h1 class="page-title">心愿墙</h1>
        <p class="page-sub">
          {{ store.total }} 条心愿挂在墙上。不用留名，写完就在这儿。
        </p>
      </div>
      <img class="wishes-mascot" :src="mascotMain" alt="揽诸在心愿墙等你" />
    </header>

    <mao-card padding="lg" class="composer-card">
      <div class="mt-card-body stack">
        <mao-text-area
          label="写点什么"
          hint="最多 200 字"
          placeholder="此刻想说什么都可以。"
          rows="4"
          :value="draft"
          @mt-input="setDraft"
        ></mao-text-area>

        <div class="composer-foot">
          <span class="muted">
            {{ user ? `会以「${user.name}」的名字挂上去` : '不用登录，会以「匿名」挂上去' }}
          </span>
          <mao-button
            color="primary"
            :disabled="!canPost ? '' : undefined"
            @click="submit"
          >
            {{ posting ? '正在挂…' : '挂上去' }}
          </mao-button>
        </div>

        <mao-notice v-if="posted" tone="blue" title="已挂好">
          已经挂上去了，刷新一下就还在。
        </mao-notice>
        <p v-else-if="error" class="composer-error" role="alert">{{ error }}</p>
      </div>
    </mao-card>

    <div v-if="store.loading && !store.wishes.length" class="wish-empty">
      正在把心愿取回来……
    </div>

    <div v-else-if="store.error && !store.wishes.length" class="wish-error" role="alert">
      <p>{{ store.error }}</p>
      <mao-button variant="bordered" size="sm" @click="store.refresh()">再试一次</mao-button>
    </div>

    <template v-else>
      <p v-if="store.degraded && store.wishes.length" class="wish-note">
        完整的心愿墙有点慢，先显示最新的几条。
      </p>

      <div class="wish-list stack">
        <div v-for="wish in store.wishes" :key="wish.id" class="wish-wrap">
          <WishCard :wish="wish" />
        </div>
      </div>
    </template>

    <mao-card v-if="!store.loading && !store.error && !store.wishes.length" padding="lg" transparent>
      <div class="mt-card-body">
        <p class="muted">这一栏还没人说话，你第一个来？</p>
      </div>
    </mao-card>

    <div v-if="store.hasMore" class="load-more">
      <mao-button variant="bordered" :disabled="store.loading ? '' : undefined" @click="store.loadMore()">
        {{ store.loading ? '正在取…' : '再看一些' }}
      </mao-button>
    </div>
  </div>
</template>

<style scoped>
.wishes-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  max-width: none;
}

.wishes-mascot {
  flex: none;
  width: 96px;
  height: 96px;
  object-fit: contain;
  filter: drop-shadow(0 8px 14px rgb(0 0 0 / 0.12));
  animation: mascot-float 5s var(--lyxy-ease-soft) infinite;
}

@keyframes mascot-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-7px);
  }
}

.composer-card {
  margin-bottom: 22px;
}

.composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.composer-error {
  color: var(--mt-color-danger);
  font-size: var(--mt-fs-xs);
}

.wish-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wish-empty {
  padding: 40px 0;
  color: var(--mt-muted);
  text-align: center;
}

.wish-note {
  margin-bottom: 8px;
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
}

.wish-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 32px 0;
  color: var(--mt-muted);
}

.load-more {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

@media (max-width: 560px) {
  .composer-foot {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
