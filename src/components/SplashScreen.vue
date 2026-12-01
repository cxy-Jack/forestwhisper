<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import mascotMain from '@/assets/mascot/lanzhu-main.png'
import nightWindow from '@/assets/illustrations/night-window.png'

const emit = defineEmits<{ done: [] }>()
const leaving = ref(false)
let leaveTimer: number | undefined
let doneTimer: number | undefined

function finish() {
  if (leaving.value) return
  leaving.value = true
  window.clearTimeout(doneTimer)
  leaveTimer = window.setTimeout(() => emit('done'), 620)
}

onMounted(() => {
  doneTimer = window.setTimeout(finish, 2400)
})

onBeforeUnmount(() => {
  window.clearTimeout(leaveTimer)
  window.clearTimeout(doneTimer)
})
</script>

<template>
  <div class="splash" :class="{ leaving }" role="status" aria-label="正在进入林影心语" @click="finish">
    <div class="splash-scene" :style="{ backgroundImage: `url(${nightWindow})` }" aria-hidden="true"></div>
    <div class="splash-shade" aria-hidden="true"></div>

    <div class="splash-content">
      <img class="splash-mascot" :src="mascotMain" alt="" />

      <div class="splash-brand">
        <p class="splash-eyebrow">一个记录心情的地方</p>
        <h1 class="splash-name">林影心语</h1>
        <p class="splash-sub">夜里也开着</p>
      </div>

      <div class="splash-bar" aria-hidden="true"><span></span></div>
      <p class="splash-tip">正在进入…</p>
    </div>

    <button class="splash-skip" type="button" @click.stop="finish">跳过</button>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #f3ede4;
  background: #1b211e;
  cursor: pointer;
  transition: opacity 600ms var(--lyxy-ease-soft);
}

.splash.leaving {
  opacity: 0;
}

.splash-scene {
  position: absolute;
  inset: -6%;
  background-position: center;
  background-size: cover;
  opacity: 0;
  animation: splash-scene-in 1.4s var(--lyxy-ease-out) 100ms both;
}

.splash-shade {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(80% 60% at 50% 42%, rgb(20 26 23 / 0.18) 0%, rgb(20 26 23 / 0.72) 100%),
    linear-gradient(180deg, rgb(16 20 18 / 0.34) 0%, rgb(16 20 18 / 0.62) 100%);
}

.splash-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.splash-mascot {
  position: relative;
  width: clamp(150px, 22vw, 210px);
  height: clamp(150px, 22vw, 210px);
  object-fit: contain;
  opacity: 0;
  animation: splash-mascot-in 720ms var(--lyxy-ease-out) 120ms both;
}

.splash-brand {
  opacity: 0;
  animation: splash-rise 700ms var(--lyxy-ease-out) 520ms both;
}

.splash-eyebrow {
  margin-top: 18px;
  color: rgb(243 237 228 / 0.66);
  font-family: var(--mt-mono);
  font-size: 11px;
  letter-spacing: 0.22em;
}

.splash-name {
  margin-top: 8px;
  font-family: var(--mt-font-display);
  font-size: clamp(36px, 7vw, 54px);
  font-weight: 650;
  letter-spacing: 0.16em;
  text-indent: 0.16em;
  line-height: 1.2;
}

.splash-sub {
  margin-top: 10px;
  color: rgb(243 237 228 / 0.78);
  font-size: var(--mt-fs-sm);
  letter-spacing: 0.06em;
}

.splash-bar {
  width: min(220px, 56vw);
  height: 3px;
  margin-top: 34px;
  overflow: hidden;
  border-radius: var(--mt-radius-pill);
  background: rgb(255 255 255 / 0.14);
  opacity: 0;
  animation: splash-fade-in 400ms var(--lyxy-ease-out) 900ms both;
}

.splash-bar span {
  display: block;
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: #dc9a92;
  animation: splash-progress 1.9s var(--lyxy-ease-soft) 940ms both;
}

.splash-tip {
  margin-top: 12px;
  color: rgb(243 237 228 / 0.5);
  font-family: var(--mt-mono);
  font-size: 10px;
  letter-spacing: 0.14em;
  opacity: 0;
  animation: splash-fade-in 400ms var(--lyxy-ease-out) 1s both;
}

.splash-skip {
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 2;
  padding: 7px 14px;
  border: 1px solid rgb(255 255 255 / 0.2);
  border-radius: var(--mt-radius-pill);
  background: rgb(255 255 255 / 0.08);
  color: rgb(243 237 228 / 0.7);
  font: inherit;
  font-size: var(--mt-fs-xs);
  opacity: 0;
  backdrop-filter: blur(6px);
  animation: splash-fade-in 400ms var(--lyxy-ease-out) 1.2s both;
  transition: background-color var(--mt-dur-fast) var(--mt-ease);
}

.splash-skip:hover {
  background: rgb(255 255 255 / 0.16);
  color: #f3ede4;
}

@keyframes splash-scene-in {
  from {
    opacity: 0;
    transform: scale(1.08);
  }
  to {
    opacity: 0.62;
    transform: scale(1);
  }
}

@keyframes splash-mascot-in {
  from {
    opacity: 0;
    transform: translateY(28px) scale(0.86);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes splash-rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes splash-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes splash-progress {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .splash-scene,
  .splash-mascot,
  .splash-brand,
  .splash-bar,
  .splash-bar span,
  .splash-tip,
  .splash-skip {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
  }
}
</style>
