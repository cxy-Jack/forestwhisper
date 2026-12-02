<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { ChatMessage } from '@/data/types'
import { eventValue } from '@/maotaui'
import { apiBaseUrl } from '@/api/client'
import mascotMain from '@/assets/mascot/lanzhu-main.png'

const router = useRouter()
let messageId = 0
const nextId = () => `m${++messageId}`

const messages = ref<ChatMessage[]>([
  {
    id: nextId(),
    role: 'companion',
    content:
      '来了。我不是咨询师，就是在这儿听你说。\n今晚想聊点什么？说什么都行。',
    time: '现在'
  }
])

const draft = ref('')
const typing = ref(false)
const streaming = ref(false)
const conversationId = ref('')
const listEl = ref<HTMLElement | null>(null)
let controller: AbortController | null = null

const rules: { keys: string[]; replies: string[] }[] = [
  {
    keys: ['睡不着', '失眠', '睡不好', '熬夜'],
    replies: [
      '睡不着的时候别硬躺，越急着睡越睡不着。\n可以试试「呼吸」页的 4-7-8：吸 4 秒、停 7 秒、呼 8 秒，做三轮，整个人会松一些。'
    ]
  },
  {
    keys: ['焦虑', '紧张', '心慌', '担心', '害怕'],
    replies: [
      '焦虑上来的那几分钟确实不好受。\n有个简单的办法：说出你现在能看到的 3 样东西、听到的 2 种声音、摸到的 1 样东西。先把注意力拉回眼前，再说说发生了什么。'
    ]
  },
  {
    keys: ['难过', '低落', '沮丧', '想哭', 'emo', '抑郁'],
    replies: [
      '难过的时候确实什么都提不起劲。\n想说就说，不想说也行。我在这儿，你说什么我都听着。'
    ]
  },
  {
    keys: ['孤独', '没人', '孤单', '一个人', '朋友'],
    replies: [
      '一个人待着的时候容易想多。\n心愿墙上这会儿也有人醒着，去留句话，可能就有人回你。'
    ]
  },
  {
    keys: ['压力', '累', '撑不住', '好难', '崩溃', '忙'],
    replies: [
      '听你说这些，感觉你最近事情挺多的。\n今晚先挑一件最不要紧的放一放，剩下的明天再说。'
    ]
  }
]

const crisisKeys = ['自残', '伤害自己', '不想活', '自杀', '结束自己', '活着没意思']

const fallback = [
  '我在听，你接着说。\n这件事让你身体有什么感觉？胸闷、头疼，还是别的？',
  '说出来就好多了。\n今晚给自己倒杯温水，先把这一阵熬过去。',
  '我听到了。不着急，想到哪说到哪。'
]

const crisisReply =
  '听你这么说，我很担心。先别一个人扛着。\n请现在就拨打全国 24 小时心理援助热线 400-161-9995。如果念头很强烈，直接去附近医院急诊，或打 120。'

function localReply(text: string) {
  for (const rule of rules) {
    if (rule.keys.some((key) => text.includes(key))) {
      return rule.replies[Math.floor(Math.random() * rule.replies.length)]
    }
  }
  return fallback[Math.floor(Math.random() * fallback.length)]
}

function push(role: ChatMessage['role'], content: string) {
  const message: ChatMessage = { id: nextId(), role, content, time: '现在' }
  messages.value.push(message)
  return message
}

function setDraft(event: Event) {
  draft.value = eventValue(event).slice(0, 300)
}

async function scrollBottom(smooth = true) {
  await nextTick()
  listEl.value?.scrollTo({ top: listEl.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

function parseEvent(block: string) {
  const dataLines: string[] = []
  for (const line of block.split('\n')) {
    if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
  }
  return dataLines.join('\n')
}

async function send() {
  const text = draft.value.trim()
  if (!text || streaming.value) return

  push('user', text)
  draft.value = ''

  if (crisisKeys.some((key) => text.includes(key))) {
    push('companion', crisisReply)
    scrollBottom()
    return
  }

  let companion: ChatMessage | null = null
  typing.value = true
  streaming.value = true
  scrollBottom()

  controller = new AbortController()
  try {
    const response = await fetch(`${apiBaseUrl()}/api/v1/ai/chat`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, conversationId: conversationId.value }),
      signal: controller.signal
    })

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('text/event-stream')) {
      const payload = await response.json().catch(() => null)
      throw new Error(payload?.msg || 'AI 服务没接上')
    }
    if (!response.body) throw new Error('没有收到回复')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
      let boundary = buffer.indexOf('\n\n')
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)

        const data = parseEvent(block)
        if (data) {
          try {
            const payload = JSON.parse(data) as {
              type?: string
              content?: string
              conversationId?: string
              error?: string
            }
            if (payload.type === 'conversation' && payload.conversationId) {
              conversationId.value = payload.conversationId
            } else if (payload.type === 'content' && payload.content) {
              typing.value = false
              if (!companion) companion = push('companion', '')
              companion.content += payload.content
              scrollBottom(false)
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'AI 暂时没有回应')
            }
          } catch (err) {
            if (err instanceof SyntaxError) {
              // 忽略无法解析的心跳或空事件
            } else {
              throw err
            }
          }
        }

        boundary = buffer.indexOf('\n\n')
      }
    }

    if (!companion?.content.trim()) throw new Error('AI 没有返回内容')
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    if (companion?.content.trim()) {
      companion.content += '\n\n（连接断开了，我们先停一下。）'
    } else {
      push('companion', `这会儿连不上 AI，我先陪你说两句。\n\n${localReply(text)}`)
    }
  } finally {
    typing.value = false
    streaming.value = false
    controller = null
    scrollBottom()
  }
}

onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div class="chat-page">
    <div class="chat-shell">
      <header class="chat-head">
        <div class="chat-id">
          <div class="chat-avatar">
            <img :src="mascotMain" alt="揽诸" />
            <span class="status-dot" aria-hidden="true"></span>
          </div>
          <div>
            <h1>揽诸陪你聊</h1>
            <p>一位倾听者 · 非专业医疗建议</p>
          </div>
        </div>
        <mao-button variant="light" size="sm" @click="router.push('/breathe')">
          呼吸练习
        </mao-button>
      </header>

      <div ref="listEl" class="chat-list" role="log" aria-live="polite">
        <template v-for="message in messages" :key="message.id">
          <div class="message-row" :class="message.role">
            <img v-if="message.role === 'companion'" class="msg-avatar" :src="mascotMain" alt="" />
            <mao-card padding="md" :class="['message', message.role]">
              <div class="mt-card-body">
                <p v-for="(line, index) in message.content.split('\n')" :key="index">{{ line }}</p>
              </div>
            </mao-card>
          </div>
        </template>

        <div v-if="typing" class="message-row companion">
          <img class="msg-avatar" :src="mascotMain" alt="" />
          <mao-card padding="md" class="message companion typing" aria-label="正在输入">
            <div class="mt-card-body">
              <span></span><span></span><span></span>
            </div>
          </mao-card>
        </div>
      </div>

      <mao-card padding="md" class="chat-input-card">
        <div class="mt-card-body chat-input-row">
          <mao-text-field
            class="chat-input"
            label="输入消息"
            hint="最多 300 字"
            placeholder="把心里的话，轻轻放在这里……"
            :value="draft"
            @mt-input="setDraft"
            @keydown.enter="send"
          ></mao-text-field>
          <mao-button
            color="primary"
            icon
            aria-label="发送"
            :disabled="!draft.trim() || streaming ? '' : undefined"
            @click="send"
          >
            <mao-icon name="arrow-up" size="18"></mao-icon>
          </mao-button>
        </div>
      </mao-card>

      <p class="chat-disclaimer">
        如果你正经历强烈的痛苦或有伤害自己的念头，请立即拨打
        <mao-link href="tel:4001619995">400-161-9995</mao-link>。
      </p>
    </div>
  </div>
</template>

<style scoped>
.chat-page {
  height: calc(100vh - 65px);
  min-height: 620px;
  padding: 18px;
}

.chat-shell {
  width: min(100%, 760px);
  height: 100%;
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 4px 2px 16px;
}

.chat-id {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chat-id h1 {
  font-size: var(--mt-fs-lg);
}

.chat-id p {
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
}

.chat-avatar {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--mt-success-soft);
}

.chat-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
}

.status-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 10px;
  height: 10px;
  border: 2px solid var(--mt-bg);
  border-radius: 50%;
  background: var(--mt-success);
}

.chat-id h1 {
  font-family: var(--mt-font-display);
}

.chat-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 2px;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  max-width: 88%;
}

.message-row.user {
  align-self: flex-end;
}

.message-row.companion {
  align-self: flex-start;
}

.msg-avatar {
  flex: none;
  width: 34px;
  height: 34px;
  object-fit: contain;
  border-radius: 50%;
  background: var(--mt-success-soft);
}

.message {
  line-height: 1.75;
}

.message.user {
  background: var(--mt-primary-soft);
}

.message.companion {
  background: var(--mt-surface-1);
}

.message p + p {
  margin-top: 8px;
}

.typing {
  display: flex;
  gap: 5px;
}

.typing span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mt-text-muted);
  animation: bob 1s ease-in-out infinite;
}

.typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.typing span:nth-child(3) {
  animation-delay: 0.3s;
}

.chat-input-card {
  flex: none;
}

.chat-input-row {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.chat-input {
  flex: 1;
}

.chat-disclaimer {
  color: var(--mt-text-muted);
  font-size: var(--mt-fs-xs);
  line-height: 1.6;
  text-align: center;
}

@keyframes bob {
  50% {
    transform: translateY(-4px);
    opacity: 0.5;
  }
}

@media (max-width: 560px) {
  .chat-page {
    height: auto;
    min-height: calc(100vh - 65px);
    padding: 12px;
  }

  .chat-shell {
    min-height: calc(100vh - 89px);
  }

  .chat-list {
    min-height: 360px;
  }

  .message-row {
    max-width: 94%;
  }

  .msg-avatar {
    width: 28px;
    height: 28px;
  }
}
</style>
