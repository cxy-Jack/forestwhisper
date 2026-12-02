import { api } from './client'

export interface FeedAuthor {
  uid: number
  name: string
}

export interface FeedItem {
  kind: 'content' | 'wish'
  type?: string
  id: number
  title: string
  excerpt: string
  created: number
  author: FeedAuthor
  category?: { mid: number; name: string }
  tags?: string[]
  stats: { views: number; comments: number; likes: number }
}

export interface FeedPage {
  mode: 'recommend' | 'latest'
  items: FeedItem[]
  next_cursor?: string
}

export function fetchFeed(
  mode: FeedPage['mode'],
  limit = 20,
  cursor = ''
): Promise<FeedPage> {
  const params = new URLSearchParams({ mode, limit: String(limit) })
  if (cursor) params.set('cursor', cursor)
  return api<FeedPage>(`/feed?${params.toString()}`)
}
