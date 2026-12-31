import { createApp } from 'vue'
import 'tdesign-vue-next/es/style/css.mjs'
import TButton from 'tdesign-vue-next/es/button/index.mjs'
import TTag from 'tdesign-vue-next/es/tag/index.mjs'
import App from './App.vue'
import './style.css'

createApp(App).use(TButton).use(TTag).mount('#app')
