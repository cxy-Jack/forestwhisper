<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { apiRegister, apiSendRegisterCode } from '@/api/auth'
import { ApiError } from '@/api/client'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const router = useRouter()
const route = useRoute()
const { login, refreshUser } = useAuth()

const mode = ref<'login' | 'register'>('login')
const email = ref('')
const username = ref('')
const password = ref('')
const confirm = ref('')
const code = ref('')
const showPassword = ref(false)
const error = ref('')
const success = ref('')
const agreed = ref(false)
const loading = ref(false)
const sending = ref(false)

const countdown = ref(0)
let timer: number | undefined

const isLogin = computed(() => mode.value === 'login')
const emailValid = computed(() => /^\S+@\S+\.\S+$/.test(email.value))
const passwordValid = computed(() => /^(?=.*[A-Za-z])(?=.*\d).{8,16}$/.test(password.value))
const canSendCode = computed(() => emailValid.value && countdown.value === 0 && !sending.value)
const canSubmit = computed(() => {
  if (loading.value) return false
  if (!emailValid.value || !passwordValid.value) return false
  if (isLogin.value) return true
  return (
    username.value.trim().length >= 2 &&
    confirm.value === password.value &&
    /^[A-Za-z0-9]{6}$/.test(code.value.trim()) &&
    agreed.value
  )
})

function errorText(err: unknown) {
  return err instanceof ApiError ? err.message : '网络不太顺，稍后再试一次。'
}

function startCountdown() {
  countdown.value = 60
  timer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0 && timer) {
      window.clearInterval(timer)
      timer = undefined
    }
  }, 1000)
}

async function sendCode() {
  if (!canSendCode.value) return
  sending.value = true
  error.value = ''
  success.value = ''
  try {
    await apiSendRegisterCode(email.value.trim())
    success.value = '验证码已发出，去邮箱看看，也可能在垃圾箱里。'
    startCountdown()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    sending.value = false
  }
}

function switchMode(next: 'login' | 'register') {
  mode.value = next
  error.value = ''
  success.value = ''
  password.value = ''
  confirm.value = ''
  code.value = ''
  if (timer) {
    window.clearInterval(timer)
    timer = undefined
  }
  countdown.value = 0
}

async function submit() {
  error.value = ''
  success.value = ''
  if (!canSubmit.value) {
    if (!emailValid.value) error.value = '请填写有效的邮箱地址。'
    else if (!passwordValid.value) error.value = '密码需 8–16 位，并同时包含字母和数字。'
    else if (!isLogin.value && username.value.trim().length < 2) error.value = '昵称至少 2 个字。'
    else if (!isLogin.value && confirm.value !== password.value) error.value = '两次输入的密码不一致。'
    else if (!isLogin.value && !/^[A-Za-z0-9]{6}$/.test(code.value.trim())) error.value = '验证码是 6 位字母或数字。'
    else if (!isLogin.value && !agreed.value) error.value = '请先勾选下面的说明。'
    return
  }

  loading.value = true
  try {
    if (isLogin.value) {
      await login(email.value.trim(), password.value)
    } else {
      await apiRegister(email.value.trim(), username.value.trim(), password.value, code.value.trim())
      await refreshUser()
    }
    success.value = isLogin.value ? '欢迎回来。' : '账户已创建。'
    const next = typeof route.query.next === 'string' ? route.query.next : '/'
    window.setTimeout(() => router.push(next), 500)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="auth-page">
    <div class="auth-frame">
      <!-- 品牌侧 -->
      <aside class="auth-aside">
        <RouterLink to="/" class="aside-brand">
          <img :src="mascotMain" alt="" />
          <span>林影心语</span>
        </RouterLink>

        <div class="aside-main">
          <p class="aside-kicker">关于这里 · 01</p>
          <h2>想说的话，<br />写在这里。</h2>
          <p class="aside-lede">写心愿、做测评，或者只是坐一会儿。</p>
          <span class="aside-rule" aria-hidden="true"></span>
        </div>

        <div class="aside-foot">
          <span class="foot-mark" aria-hidden="true">揽</span>
          <div>
            <strong>揽诸</strong>
            <small>夜里也开着</small>
          </div>
        </div>
      </aside>

      <!-- 表单侧 -->
      <main class="auth-main">
        <div class="form-wrap">
          <div class="mode-tabs" role="tablist" aria-label="登录或注册">
            <button
              type="button"
              role="tab"
              :aria-selected="isLogin"
              :class="{ active: isLogin }"
              @click="switchMode('login')"
            >
              登录
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="!isLogin"
              :class="{ active: !isLogin }"
              @click="switchMode('register')"
            >
              注册
            </button>
          </div>

          <header class="form-head">
            <h1>{{ isLogin ? '欢迎回来' : '创建账户' }}</h1>
            <p>{{ isLogin ? '登录后，心愿和拥抱会记在你名下。' : '填几项就能开始，测评结果仍然只留在本机。' }}</p>
          </header>

          <form class="fields" @submit.prevent="submit">
            <label class="field">
              <span class="field-label">邮箱</span>
              <input
                v-model="email"
                type="email"
                placeholder="you@example.com"
                autocomplete="email"
                maxlength="60"
                @input="error = ''"
              />
            </label>

            <label v-if="!isLogin" class="field">
              <span class="field-label">昵称</span>
              <input
                v-model="username"
                type="text"
                placeholder="别人会看到这个名字"
                autocomplete="username"
                maxlength="32"
                @input="error = ''"
              />
            </label>

            <label v-if="!isLogin" class="field">
              <span class="field-label">验证码</span>
              <span class="field-control code-control">
                <input
                  v-model="code"
                  type="text"
                  inputmode="text"
                  placeholder="6 位字母或数字"
                  maxlength="6"
                  @input="error = ''"
                />
                <button
                  class="code-btn"
                  type="button"
                  :disabled="!canSendCode"
                  @click="sendCode"
                >
                  {{ sending ? '发送中…' : countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
                </button>
              </span>
            </label>

            <label class="field">
              <span class="field-label">密码</span>
              <span class="field-control">
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  :placeholder="isLogin ? '输入密码' : '8–16 位，含字母和数字'"
                  :autocomplete="isLogin ? 'current-password' : 'new-password'"
                  maxlength="16"
                  @input="error = ''"
                />
                <button
                  class="eye"
                  type="button"
                  :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                  @click="showPassword = !showPassword"
                >
                  <mao-icon :name="showPassword ? 'eye-off' : 'eye'" size="17"></mao-icon>
                </button>
              </span>
            </label>

            <label v-if="!isLogin" class="field">
              <span class="field-label">确认密码</span>
              <input
                v-model="confirm"
                type="password"
                placeholder="再输入一次"
                autocomplete="new-password"
                maxlength="16"
                @input="error = ''"
              />
            </label>

            <label v-if="!isLogin" class="agree">
              <input v-model="agreed" type="checkbox" />
              <span>我了解这里不是医疗服务，遇到危机请拨打 400-161-9995。</span>
            </label>

            <p v-if="isLogin" class="login-hint">登录状态会在浏览器里保留 7 天。</p>

            <p v-if="error" class="message error" role="alert">{{ error }}</p>
            <p v-if="success" class="message success" role="status">{{ success }}</p>

            <button class="submit" type="submit" :disabled="!canSubmit">
              {{ loading ? '请稍等…' : isLogin ? '登录' : '创建账户' }}
              <mao-icon name="arrow-right" size="16"></mao-icon>
            </button>
          </form>

          <div class="divider"><span>或</span></div>

          <button class="guest" type="button" @click="router.push('/')">先不登录，逛一逛</button>
        </div>

        <footer class="auth-foot">心愿与登录状态保存在服务端，测评结果只留在本机。</footer>
      </main>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  display: grid;
  min-height: calc(100vh - var(--app-topbar-height));
  padding: 40px 32px;
  place-items: center;
  background: var(--mt-bg);
}

.auth-frame {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  width: min(100%, 1000px);
  min-height: 620px;
  border: 1px solid var(--mt-border);
}

/* ── 品牌侧 ───────────────────────────── */

.auth-aside {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 40px;
  background: var(--mt-surface-2);
}

.aside-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  align-self: flex-start;
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-md);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.aside-brand img {
  width: 30px;
  height: 30px;
  object-fit: contain;
}

.aside-main {
  margin: auto 0;
}

.aside-kicker {
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: 10px;
  letter-spacing: 0.16em;
}

.aside-main h2 {
  margin: 20px 0 18px;
  font-family: var(--mt-font-display);
  font-size: clamp(32px, 4.4vw, 46px);
  font-weight: 500;
  line-height: 1.42;
  letter-spacing: 0.04em;
}

.aside-lede {
  color: var(--mt-muted);
  font-size: var(--mt-fs-sm);
  line-height: 1.95;
  letter-spacing: 0.02em;
}

.aside-rule {
  display: block;
  width: 36px;
  height: 1px;
  margin-top: 28px;
  background: var(--mt-line-strong);
}

.aside-foot {
  display: flex;
  align-items: center;
  gap: 12px;
}

.foot-mark {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--mt-line-strong);
  color: var(--mt-muted);
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-sm);
}

.aside-foot div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.aside-foot strong {
  font-size: var(--mt-fs-sm);
  font-weight: 600;
}

.aside-foot small {
  color: var(--mt-faint);
  font-size: 10px;
  letter-spacing: 0.08em;
}

/* ── 表单侧 ───────────────────────────── */

.auth-main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 44px 56px;
  background: var(--mt-surface);
}

.form-wrap {
  width: min(100%, 360px);
  margin-inline: auto;
}

.mode-tabs {
  display: flex;
  gap: 28px;
  margin-bottom: 30px;
  border-bottom: 1px solid var(--mt-border);
}

.mode-tabs button {
  position: relative;
  padding: 0 0 12px;
  border: 0;
  background: transparent;
  color: var(--mt-faint);
  font: inherit;
  font-size: var(--mt-fs-sm);
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: color var(--mt-dur-fast) var(--mt-ease);
}

.mode-tabs button::after {
  content: '';
  position: absolute;
  inset: auto 0 -1px;
  height: 1px;
  background: var(--mt-text);
  transform: scaleX(0);
  transition: transform var(--mt-dur) var(--mt-ease);
}

.mode-tabs button.active {
  color: var(--mt-text);
}

.mode-tabs button.active::after {
  transform: scaleX(1);
}

.form-head h1 {
  font-family: var(--mt-font-display);
  font-size: clamp(26px, 3vw, 32px);
  font-weight: 550;
  letter-spacing: 0.03em;
}

.form-head p {
  margin-top: 8px;
  color: var(--mt-muted);
  font-size: var(--mt-fs-sm);
}

.fields {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 30px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  color: var(--mt-muted);
  font-size: var(--mt-fs-xs);
  letter-spacing: 0.08em;
}

.field input {
  width: 100%;
  padding: 8px 0 10px;
  border: 0;
  border-bottom: 1px solid var(--mt-border);
  border-radius: 0;
  outline: 0;
  background: transparent;
  color: var(--mt-text);
  font: inherit;
  font-size: var(--mt-fs-md);
  letter-spacing: 0.02em;
  transition: border-color var(--mt-dur-fast) var(--mt-ease);
}

.field input::placeholder {
  color: var(--mt-faint);
}

.field input:focus {
  border-color: var(--mt-text);
}

.field-control {
  position: relative;
  display: block;
}

.eye,
.code-btn {
  position: absolute;
  top: 50%;
  right: 0;
  display: grid;
  place-items: center;
  transform: translateY(-40%);
  border: 0;
  background: transparent;
  color: var(--mt-muted);
  cursor: pointer;
}

.eye {
  width: 28px;
  height: 28px;
}

.eye:hover,
.code-btn:not(:disabled):hover {
  color: var(--mt-text);
}

.code-btn {
  padding: 4px 0 4px 12px;
  font: inherit;
  font-size: var(--mt-fs-xs);
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.code-btn:disabled {
  color: var(--mt-faint);
  cursor: not-allowed;
}

.code-hint {
  color: var(--mt-faint);
  font-family: var(--mt-mono);
  font-size: 11px;
}

.agree,
.remember {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
  color: var(--mt-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
}

.agree input,
.remember input {
  flex: none;
  width: 13px;
  height: 13px;
  margin-top: 2px;
  accent-color: var(--mt-accent);
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: var(--mt-fs-xs);
}

.row-note {
  color: var(--mt-faint);
}

.login-hint {
  color: var(--mt-faint);
  font-size: var(--mt-fs-xs);
}

.message {
  margin: -4px 0 0;
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
}

.message.error {
  color: var(--mt-color-danger);
}

.message.success {
  color: var(--mt-sage);
}

.submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 46px;
  margin-top: 4px;
  border: 1px solid var(--mt-text);
  background: var(--mt-text);
  color: var(--mt-bg);
  font: inherit;
  font-size: var(--mt-fs-sm);
  letter-spacing: 0.1em;
  cursor: pointer;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    color var(--mt-dur-fast) var(--mt-ease),
    opacity var(--mt-dur-fast) var(--mt-ease);
}

.submit:hover:not(:disabled) {
  background: transparent;
  color: var(--mt-text);
}

.submit:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 24px 0;
  color: var(--mt-faint);
  font-size: 10px;
  letter-spacing: 0.1em;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--mt-border);
}

.guest {
  display: block;
  width: 100%;
  padding: 8px;
  border: 0;
  background: transparent;
  color: var(--mt-muted);
  font: inherit;
  font-size: var(--mt-fs-sm);
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: color var(--mt-dur-fast) var(--mt-ease);
}

.guest:hover {
  color: var(--mt-text);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.auth-foot {
  margin-top: 36px;
  color: var(--mt-faint);
  font-size: 10px;
  letter-spacing: 0.04em;
  text-align: center;
}

@media (max-width: 760px) {
  .auth-page {
    padding: 0;
  }

  .auth-frame {
    grid-template-columns: 1fr;
    min-height: 100vh;
    border: 0;
  }

  .auth-aside {
    min-height: 220px;
    padding: 28px;
  }

  .aside-main h2 {
    font-size: 30px;
  }

  .auth-main {
    padding: 32px 28px 28px;
  }
}
</style>
