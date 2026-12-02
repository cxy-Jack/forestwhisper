import { api } from './client'

export interface ContentDetail {
  cid: number
  title: string
  text: string
  created: number
  modified: number
  type: string
  status: string
  author_id: number
  hasPassword: boolean
  views: number
  comments_num: number
  category?: { mid: number; name: string }
  author?: { uid: number; name: string }
  tags?: Array<{ id: number; name: string; slug?: string }>
}

export function fetchContent(cid: number) {
  return api<ContentDetail>(`/content/${cid}`, { timeoutMs: 12_000 })
}
