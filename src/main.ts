import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { restoreSession } from './stores/session'
import './assets/main.css'

const app = createApp(App)
app.use(createPinia())
restoreSession()
app.use(router)
app.config.errorHandler = (err) => {
  console.error('[CloudDesk]', err)
}
app.mount('#app')
