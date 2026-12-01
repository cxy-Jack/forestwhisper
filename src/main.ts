import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'maotaui'
import 'maotaui/styles.css'
import App from './App.vue'
import router from './router'
import { initTheme } from './composables/useTheme'
import './styles/app.scss'

initTheme()

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

// Vue 已接管渲染，移除纯 CSS 首屏启动画面（此时 Vue 开屏动画会接续展示）
document.getElementById('boot-screen')?.remove()
