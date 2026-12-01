import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Wish } from '@/data/types'
import {
  createWish as apiCreateWish,
  fetchLatestWishes,
  fetchMyWishes,
  fetchWishes,
  toggleWishLike
} from '@/api/wishes'
import type { ApiWish } from '@/api/wishes'
import { ApiError } from '@/api/client'

const PAGE_SIZE = 20

function timeLabel(created: number) {
  const diff = Math.max(0, Date.now() - created * 1000)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`

  const date = new Date(created * 1000)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function mapWish(item: ApiWish): Wish {
  return {
    id: item.id,
    content: item.content,
    author: item.author || '匿名',
    authorId: item.authorId,
    likes: item.likes,
    liked: item.liked,
    createdAt: item.created,
    timeLabel: timeLabel(item.created)
  }
}

function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : '网络不太顺，稍后再试一次。'
}

export const useWishesStore = defineStore('wishes', () => {
  const wishes = ref<Wish[]>([])
  const myWishes = ref<Wish[]>([])
  const total = ref(0)
  const page = ref(0)
  const loading = ref(false)
  const error = ref('')
  const loaded = ref(false)
  const degraded = ref(false)

  const hasMore = computed(() => wishes.value.length < total.value)

  async function load(targetPage = 1, mode: 'replace' | 'append' = 'replace') {
    if (loading.value) return
    loading.value = true
    error.value = ''
    try {
      const data = await fetchWishes(targetPage, PAGE_SIZE)
      const items = data.items.map(mapWish)
      wishes.value = mode === 'append' ? [...wishes.value, ...items] : items
      total.value = data.total
      page.value = targetPage
      loaded.value = true
      degraded.value = false
    } catch (err) {
      if (mode === 'replace') {
        try {
          const fallback = (await fetchLatestWishes()).map(mapWish)
          wishes.value = fallback
          total.value = fallback.length
          page.value = 1
          loaded.value = true
          degraded.value = true
          return
        } catch {
          // 兜底也失败时，展示原始错误
        }
      }
      error.value = errorText(err)
    } finally {
      loading.value = false
    }
  }

  function ensureLoaded() {
    if (loaded.value || loading.value) return
    load(1)
  }

  function refresh() {
    return load(1)
  }

  function loadMore() {
    if (!hasMore.value || loading.value) return
    return load(page.value + 1, 'append')
  }

  async function addWish(content: string, name: string) {
    await apiCreateWish(name, content)
    await load(1)
  }

  async function toggleHug(id: number) {
    const target =
      wishes.value.find((item) => item.id === id) ?? myWishes.value.find((item) => item.id === id)
    if (!target) return

    const result = await toggleWishLike(id)
    wishes.value = wishes.value.map((item) =>
      item.id === id ? { ...item, liked: result.liked, likes: result.count } : item
    )
    myWishes.value = myWishes.value.map((item) =>
      item.id === id ? { ...item, liked: result.liked, likes: result.count } : item
    )
  }

  async function loadMine() {
    try {
      myWishes.value = (await fetchMyWishes()).map((item) => ({ ...mapWish(item), mine: true }))
    } catch {
      myWishes.value = []
    }
  }

  return {
    wishes,
    myWishes,
    total,
    loading,
    error,
    loaded,
    degraded,
    hasMore,
    ensureLoaded,
    refresh,
    loadMore,
    addWish,
    toggleHug,
    loadMine
  }
})
