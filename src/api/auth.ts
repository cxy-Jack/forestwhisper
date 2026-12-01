import { api } from './client'

interface LoginResult {
  uid: number
  name: string
  email: string
}

export interface MeResult {
  uid: number
  name: string
  email: string
  createdAt: number
}

export function apiLogin(email: string, passwd: string) {
  return api<LoginResult>('/user/login', { method: 'POST', body: { email, passwd } })
}

export function apiMe() {
  return api<MeResult>('/user/me')
}

export function apiLogout() {
  return api<null>('/user/logout', { method: 'POST' })
}

export function apiSendRegisterCode(email: string) {
  return api<{ codeSalt: string }>('/user/email/code/register', {
    method: 'POST',
    body: { email }
  })
}

export function apiRegister(email: string, username: string, passwd: string, code: string) {
  return api<null>('/user/register', {
    method: 'POST',
    body: { email, username, passwd, code }
  })
}
