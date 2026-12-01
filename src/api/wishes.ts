interface ApiWish {
  id: number
  created: number
  author: string
  authorId: number
  content: string
  likes: number
  liked: boolean
  status?: string
}

interface WishPage {
  total: number
  page: number
  limit: number
  items: ApiWish[]
}

interface LikeResult {
  liked: boolean
  count: number
}

import { api } from './client'

interface FeedItem {
  kind: 'content' | 'wish'
  id: number
  excerpt: string
  created: number
  author: { uid: number; name: string }
  stats: { likes: number }
}

interface FeedResult {
  items: FeedItem[]
}

export type { ApiWish }

export function fetchWishes(page: number, limit = 20) {
  return api<WishPage>(`/wish?page=${page}&limit=${limit}`, { timeoutMs: 12_000 })
}

/** /wish 偶发超时时，用信息流里的心愿兜底，避免整页卡在加载中 */
export async function fetchLatestWishes() {
  const result = await api<FeedResult>('/feed?mode=latest&limit=30', { timeoutMs: 12_000 })
  return result.items
    .filter((item) => item.kind === 'wish')
    .map((item) => ({
      id: item.id,
      created: item.created,
      author: item.author.name,
      authorId: item.author.uid,
      content: item.excerpt,
      likes: item.stats.likes,
      liked: false
    }))
}

export function fetchMyWishes() {
  return api<ApiWish[]>('/wish/my')
}

export function createWish(name: string, content: string) {
  return api<{ id: number }>('/wish', { method: 'POST', body: { name, content } })
}

export function deleteWish(id: number) {
  return api<null>(`/wish/${id}/del`, { method: 'POST' })
}

export function toggleWishLike(id: number) {
  return api<LikeResult>('/like/toggle', {
    method: 'POST',
    body: { target_type: 'wish', target_id: id }
  })
}
