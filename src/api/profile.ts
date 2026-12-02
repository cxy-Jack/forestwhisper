import { api } from './client'
import { fetchFeed } from './feed'
import type { FeedItem } from './feed'
import { fetchWishes } from './wishes'
import type { ApiWish } from './wishes'

export type { FeedItem }

interface LikeItem {
  id: number
  target_type: string
  target_id: number
  created: number
}

interface LikePage {
  total: number
  page: number
  limit: number
  items: LikeItem[]
}

export interface FeedResult {
  items: FeedItem[]
  truncated: boolean
}

export interface PublicUser {
  uid: number
  name: string
  bio?: string
  createdAt?: number
}

export interface LikedWishTarget {
  id: number
  created: number
}

export interface LikedWishResult {
  items: LikedWishTarget[]
  total: number
}

export function fetchPublicUser(uid: number) {
  return api<PublicUser>(`/user/${uid}`, { timeoutMs: 12_000 });
}

/** 按公开信息流分页，直到凑够这个人的动态或翻完 */
export async function fetchUserFeed(uid: number, minItems = 6, maxPages = 2): Promise<FeedResult> {
  const items: FeedItem[] = []
  let cursor = ''
  let truncated = false

  for (let page = 0; page < maxPages; page++) {
    const data = await fetchFeed('latest', 30, cursor)
    items.push(...data.items)

    if (!data.next_cursor) break

    truncated = true
    const matched = items.filter((item) => item.author.uid === uid).length
    if (matched >= minItems) break
    cursor = data.next_cursor
  }

  return {
    items: items.filter((item) => item.author.uid === uid).sort((a, b) => b.created - a.created),
    truncated
  }
}

/** 点赞属于公开动态：取回某个用户赞过哪些心愿以及点赞时间 */
export async function fetchLikedWishes(uid: number, maxPages = 2): Promise<LikedWishResult> {
  const items: LikedWishTarget[] = []
  let total = 0

  for (let page = 1; page <= maxPages; page++) {
    const data = await api<LikePage>(
      `/user/${uid}/?target_type=wish&page=${page}&limit=100`,
    );
    total = data.total
    items.push(...data.items.map((item) => ({ id: item.target_id, created: item.created })))
    if (items.length >= total || data.items.length < 100) break
  }

  return { items, total }
}

export async function resolveWishes(ids: number[], maxPages = 4): Promise<ApiWish[]> {
  if (!ids.length) return []

  const wanted = new Set(ids)
  const found = new Map<number, ApiWish>()

  for (let page = 1; page <= maxPages; page++) {
    const data = await fetchWishes(page, 100)
    for (const wish of data.items) {
      if (wanted.has(wish.id)) found.set(wish.id, wish)
    }
    if (found.size >= wanted.size || data.items.length < 100) break
  }

  return [...found.values()].sort((a, b) => b.created - a.created)
}
