<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from '@/maotaui'
import { useAuth } from '@/composables/useAuth'
import { apiRegister, apiSendRegisterCode } from '@/api/auth'
import { ApiError } from '@/api/client'
import mascotMain from '@/assets/mascot/lanzhu-main.png'
import nightWindow from '@/assets/illustrations/night-window.png'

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

function notifyError(content: string) {
  toast({ tone: 'danger', content, duration: 5000, closable: true })
}

function notifySuccess(content: string) {
  toast({ tone: 'success', content })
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
  try {
    await apiSendRegisterCode(email.value.trim())
    notifySuccess('验证码已发出，请查看邮箱。')
    startCountdown()
  } catch (err) {
    notifyError(errorText(err))
  } finally {
    sending.value = false
  }
}

function switchMode(next: 'login' | 'register') {
  mode.value = next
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
  if (!canSubmit.value) {
    if (!emailValid.value) notifyError('请填写有效的邮箱地址。')
    else if (!passwordValid.value) notifyError('密码需 8–16 位，并同时包含字母和数字。')
    else if (!isLogin.value && username.value.trim().length < 2) notifyError('昵称至少 2 个字。')
    else if (!isLogin.value && confirm.value !== password.value) notifyError('两次输入的密码不一致。')
    else if (!isLogin.value && !/^[A-Za-z0-9]{6}$/.test(code.value.trim())) {
      notifyError('验证码是 6 位字母或数字。')
    } else if (!isLogin.value && !agreed.value) notifyError('请先确认服务说明。')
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
    notifySuccess(isLogin.value ? '登录成功。' : '账户已创建。')
    const next = typeof route.query.next === 'string' ? route.query.next : '/'
    window.setTimeout(() => router.push(next), 500)
  } catch (err) {
    notifyError(errorText(err))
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
    <div
      class="auth-background"
      :style="{ backgroundImage: `url(${nightWindow})` }"
      aria-hidden="true"
    ></div>

    <main class="auth-card">
      <img class="auth-mascot" :src="mascotMain" alt="" />

      <h1 class="sr-only">{{ isLogin ? '登录' : '创建账户' }}</h1>
      <p class="auth-lead">{{ isLogin ? '使用邮箱继续。' : '填写邮箱完成注册。' }}</p>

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

      <form class="fields" @submit.prevent="submit">
        <label class="field">
          <span>邮箱</span>
          <input
            v-model="email"
            type="email"
            placeholder="you@example.com"
            autocomplete="email"
            maxlength="60"
          />
        </label>

        <label v-if="!isLogin" class="field">
          <span>昵称</span>
          <input
            v-model="username"
            type="text"
            placeholder="别人会看到这个名字"
            autocomplete="username"
            maxlength="32"
          />
        </label>

        <label v-if="!isLogin" class="field">
          <span>验证码</span>
          <span class="field-control code-control">
            <input
              v-model="code"
              type="text"
              inputmode="text"
              placeholder="6 位字母或数字"
              maxlength="6"
            />
            <button type="button" :disabled="!canSendCode" @click="sendCode">
              {{ sending ? '发送中…' : countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </button>
          </span>
        </label>

        <label class="field">
          <span>密码</span>
          <span class="field-control">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              :placeholder="isLogin ? '输入密码' : '8–16 位，含字母和数字'"
              :autocomplete="isLogin ? 'current-password' : 'new-password'"
              maxlength="16"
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
          <span>确认密码</span>
          <input
            v-model="confirm"
            type="password"
            placeholder="再输入一次"
            autocomplete="new-password"
            maxlength="16"
          />
        </label>

        <label v-if="!isLogin" class="agree">
          <input v-model="agreed" type="checkbox" />
          <span>我知道这里不是医疗服务，遇到危机可拨打 400-161-9995。</span>
        </label>

        <button class="submit" type="submit" :disabled="!canSubmit">
          {{ loading ? '请稍等…' : isLogin ? '登录' : '创建账户' }}
        </button>
      </form>

      <RouterLink class="guest" to="/">先不登录，继续浏览</RouterLink>
    </main>
  </div>
</template>

<style scoped>
.auth-page {
  position: relative;
  display: grid;
  min-height: calc(100vh - var(--app-topbar-height));
  padding: 48px 24px;
  place-items: center;
  overflow: hidden;
}

.auth-background {
  position: fixed;
  inset: var(--app-topbar-height) 0 0;
  z-index: -1;
  background-position: center;
  background-size: cover;
  opacity: 0.24;
  filter: blur(1.5px);
  transform: scale(1.03);
  pointer-events: none;
}

.auth-page::before {
  content: "";
  position: fixed;
  inset: var(--app-topbar-height) 0 0;
  z-index: -1;
  background:
    radial-gradient(
      60% 60% at 18% 12%,
      color-mix(in srgb, var(--mt-primary) 18%, transparent) 0%,
      transparent 70%
    ),
    radial-gradient(
      50% 50% at 88% 72%,
      color-mix(in srgb, var(--mt-success) 12%, transparent) 0%,
      transparent 70%
    );
  pointer-events: none;
}

.auth-card {
  width: min(100%, 460px);
  padding: 30px;
  border-radius: 28px;
  background: color-mix(in srgb, var(--mt-surface-1, #ffffff) 90%, transparent);
  box-shadow: 0 24px 80px rgb(15 23 42 / 0.1);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  backdrop-filter: blur(28px) saturate(160%);
  animation: lyxy-rise 420ms var(--lyxy-ease-out) both;
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .auth-card {
    background: var(--mt-surface-1, #ffffff);
  }
}

.auth-mascot {
  width: 54px;
  height: 54px;
  object-fit: contain;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.auth-lead {
  margin-top: 12px;
  color: var(--mt-text-muted, #53595f);
  font-size: var(--mt-fs-md);
}

.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
  margin-top: 22px;
  padding: 3px;
  border-radius: var(--mt-radius-pill);
  background: color-mix(
    in srgb,
    var(--mt-text-muted, #53595f) 10%,
    var(--mt-surface-1, #ffffff)
  );
}

.mode-tabs button {
  padding: 8px 12px;
  border: 0;
  border-radius: var(--mt-radius-pill);
  background: transparent;
  color: var(--mt-text-muted, #53595f);
  font-size: var(--mt-fs-sm);
  font-weight: 600;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    color var(--mt-dur-fast) var(--mt-ease);
}

.mode-tabs button.active {
  background: var(--mt-surface-1, #ffffff);
  color: var(--mt-text);
  box-shadow: 0 1px 4px rgb(15 23 42 / 0.08);
}

.mode-tabs button:focus-visible {
  outline: 2px solid var(--mt-primary);
  outline-offset: 2px;
}

.fields {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 22px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.field > span:first-child {
  color: var(--mt-text-muted, #53595f);
  font-size: var(--mt-fs-xs);
  font-weight: 600;
}

.field input {
  width: 100%;
  height: 46px;
  padding: 0 14px;
  border: 0;
  border-radius: 12px;
  outline: 0;
  background: color-mix(
    in srgb,
    var(--mt-text-muted, #53595f) 15%,
    var(--mt-surface-1, #ffffff)
  );
  color: var(--mt-text);
  font: inherit;
  font-size: var(--mt-fs-md);
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    box-shadow var(--mt-dur-fast) var(--mt-ease);
}

.field input::placeholder {
  color: var(--mt-text-faint);
}

.field input:focus {
  background: var(--mt-surface-1, #ffffff);
  box-shadow: inset 0 0 0 1.5px var(--mt-primary);
}

.field-control {
  position: relative;
  display: block;
}

.field-control input {
  padding-right: 48px;
}

.field-control button {
  position: absolute;
  top: 50%;
  right: 10px;
  padding: 4px 2px;
  border: 0;
  background: transparent;
  color: var(--mt-primary-text);
  font: inherit;
  font-size: var(--mt-fs-xs);
  transform: translateY(-50%);
}

.field-control button:disabled {
  color: var(--mt-text-faint);
}

.field-control .eye {
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  place-items: center;
  border-radius: 50%;
  color: var(--mt-text-muted, #53595f);
}

.field-control button:hover:not(:disabled) {
  color: var(--mt-text);
}

.code-control button {
  padding-left: 10px;
}

.agree {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
}

.agree input {
  flex: none;
  width: 15px;
  height: 15px;
  margin: 2px 0 0;
  accent-color: var(--mt-primary);
}

.submit {
  height: 46px;
  margin-top: 2px;
  border: 0;
  border-radius: var(--mt-radius-pill);
  background: var(--mt-primary);
  color: var(--mt-on-primary);
  font-size: var(--mt-fs-md);
  font-weight: 650;
  transition:
    background-color var(--mt-dur-fast) var(--mt-ease),
    opacity var(--mt-dur-fast) var(--mt-ease);
}

.submit:hover:not(:disabled) {
  background: color-mix(in srgb, var(--mt-primary) 86%, var(--mt-text));
}

.submit:disabled {
  background: color-mix(
    in srgb,
    var(--mt-text-muted, #53595f) 15%,
    var(--mt-surface-1, #ffffff)
  );
  color: var(--mt-text-faint, #898d91);
  opacity: 1;
  cursor: not-allowed;
}

.guest {
  display: block;
  margin-top: 18px;
  color: var(--mt-text-muted, #53595f);
  font-size: var(--mt-fs-sm);
  text-align: center;
}

.guest:hover {
  color: var(--mt-text);
  text-decoration: underline;
  text-underline-offset: 4px;
}

@media (max-width: 640px) {
  .auth-page {
    padding: 20px 14px 36px;
  }

  .auth-card {
    padding: 24px 20px;
    border-radius: 22px;
  }

}
</style>
