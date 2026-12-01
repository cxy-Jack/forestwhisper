import { ref } from 'vue'
import { apiLogin, apiLogout, apiMe } from '@/api/auth'
import type { MeResult } from '@/api/auth'

export interface UserInfo {
  uid: number
  name: string
  email: string
  account: string
  contact: string
  joinedAt: string
}

function mapUser(raw: MeResult | { uid: number; name: string; email: string }): UserInfo {
  const createdAt = 'createdAt' in raw && raw.createdAt ? raw.createdAt * 1000 : Date.now()
  return {
    uid: raw.uid,
    name: raw.name || raw.email.split('@')[0],
    email: raw.email,
    account: raw.email,
    contact: raw.email,
    joinedAt: new Date(createdAt).toISOString()
  }
}

const user = ref<UserInfo | null>(null)
const ready = ref(false)
let initPromise: Promise<void> | null = null

async function refresh() {
  try {
    user.value = mapUser(await apiMe())
  } catch {
    user.value = null
  } finally {
    ready.value = true
  }
}

export function useAuth() {
  function ensureAuth() {
    if (!initPromise) initPromise = refresh()
    return initPromise
  }

  async function login(email: string, passwd: string) {
    const result = await apiLogin(email, passwd)
    user.value = mapUser(result)
    ready.value = true
    return user.value
  }

  async function logout() {
    try {
      await apiLogout()
    } catch {
      // 本地状态照样清掉，避免卡在已登录界面
    }
    user.value = null
  }

  return { user, ready, ensureAuth, refreshUser: refresh, login, logout }
}
