<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open?: boolean
    heading?: string
    size?: 'sm' | 'md' | 'lg'
    variant?: 'default' | 'search'
  }>(),
  { open: false, heading: '', size: 'md', variant: 'default' }
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  close: []
}>()

function close() {
  emit('update:open', false)
  emit('close')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) close()
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      document.addEventListener('keydown', onKeydown)
      document.body.style.overflow = 'hidden'
    } else {
      document.removeEventListener('keydown', onKeydown)
      document.body.style.overflow = ''
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-overlay" @click.self="close">
        <div
          class="modal-panel"
          :class="[`modal-${size}`, `is-${variant}`]"
          role="dialog"
          aria-modal="true"
          :aria-label="heading || '对话框'"
        >
          <header v-if="heading" class="modal-head">
            <h2 class="modal-title">{{ heading }}</h2>
            <button class="modal-close" type="button" aria-label="关闭" @click="close">
              <mao-icon name="x" size="18"></mao-icon>
            </button>
          </header>
          <button v-else class="modal-close floating" type="button" aria-label="关闭" @click="close">
            <mao-icon name="x" size="18"></mao-icon>
          </button>

          <div class="modal-body"><slot /></div>

          <footer v-if="$slots.actions" class="modal-actions"><slot name="actions" /></footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: color-mix(in srgb, #1a1614 46%, transparent);
  backdrop-filter: blur(4px);
}

.modal-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(100%, 480px);
  max-height: min(86vh, 720px);
  padding: 28px;
  overflow: hidden;
  border: 1px solid var(--mt-border);
  border-radius: 4px;
  background: var(--mt-surface-1);
  box-shadow: 0 20px 60px rgb(0 0 0 / 0.28);
  animation: modal-in 280ms var(--lyxy-ease-out) both;
}

.modal-panel.is-search {
  width: min(100%, 560px);
  max-height: min(78vh, 680px);
  padding: 18px;
  border: 0;
  border-radius: 24px;
  background: color-mix(in srgb, var(--mt-surface-1, #ffffff) 90%, transparent);
  box-shadow: 0 24px 80px rgb(15 23 42 / 0.16);
  -webkit-backdrop-filter: blur(28px) saturate(160%);
  backdrop-filter: blur(28px) saturate(160%);
}

.modal-overlay:has(.modal-panel.is-search) {
  place-items: start center;
  padding-top: calc(var(--app-topbar-height) + 16px);
}

.modal-panel.is-search .modal-head {
  align-items: center;
  margin-bottom: 14px;
}

.modal-panel.is-search .modal-title {
  font-family: var(--mt-font);
  font-size: var(--mt-fs-md);
  font-weight: 650;
}

.modal-panel.is-search .modal-close {
  width: 30px;
  height: 30px;
  border-radius: 50%;
}

.modal-sm {
  width: min(100%, 380px);
}

.modal-lg {
  width: min(100%, 640px);
}

.modal-head {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.modal-title {
  font-family: var(--mt-font-display);
  font-size: var(--mt-fs-2xl);
  font-weight: 650;
  line-height: var(--mt-lh-tight);
}

.modal-close {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--mt-text-muted);
  transition:
    color var(--mt-dur-fast) var(--mt-ease),
    background-color var(--mt-dur-fast) var(--mt-ease),
    transform var(--mt-dur-fast) var(--mt-ease);
}

.modal-close:hover {
  color: var(--mt-text);
  background: var(--mt-surface-2);
  transform: rotate(90deg);
}

.modal-close.floating {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 1;
}

.modal-body {
  position: relative;
  min-height: 0;
  overflow-y: auto;
  color: var(--mt-text);
}

.modal-actions {
  position: relative;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid color-mix(in srgb, var(--mt-border) 60%, transparent);
}

@keyframes modal-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-enter-active {
  transition: opacity 240ms var(--lyxy-ease-out);
}

.modal-leave-active {
  transition: opacity 160ms var(--lyxy-ease-soft);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-panel {
  transition: transform 300ms var(--lyxy-ease-out);
}

.modal-leave-active .modal-panel {
  transition: transform 160ms var(--lyxy-ease-soft);
}

.modal-enter-from .modal-panel,
.modal-leave-to .modal-panel {
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 480px) {
  .modal-overlay {
    padding: 12px;
    place-items: end center;
  }

  .modal-panel {
    width: 100%;
    max-height: 88vh;
    border-radius: 4px 4px 0 0;
  }

  .modal-overlay:has(.modal-panel.is-search) {
    padding-top: calc(var(--app-topbar-height) + 8px);
    place-items: start center;
  }

  .modal-panel.is-search {
    max-height: 76vh;
    border-radius: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-panel,
  .modal-close {
    animation: none;
    transition: none;
  }
}
</style>
