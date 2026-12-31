<script setup>
import { computed, onErrorCaptured, ref, shallowRef, watch, onUnmounted, defineAsyncComponent } from 'vue'
import { me, message, unread } from './store.js'
import Icon from './components/Icon.vue'
import LoginForm from './components/LoginForm.vue'
import Market from './pages/Market.vue'

const tab = ref('猜你喜欢')
const inTrade = computed(() => ['收藏','购物车','订单','我发布的'].includes(tab.value))
const draft = ref(null)
const revision = ref(0)
const pages = {
  发布: defineAsyncComponent(() => import('./pages/Publish.vue')),
  订单: defineAsyncComponent(() => import('./pages/Orders.vue')),
  消息: defineAsyncComponent(() => import('./pages/Inbox.vue')),
  管理: defineAsyncComponent(() => import('./pages/Admin.vue')),
  个人中心: defineAsyncComponent(() => import('./pages/Profile.vue'))
}
const publicTabs = ['猜你喜欢','逛市场']
const mobileTabs = [
  ['猜你喜欢','首页','home'],['逛市场','逛市场','shop'],['发布','发布','plus'],
  ['消息','消息','chat'],['个人中心','我的','user']
]
const keyword = ref('')
const searchTerm = ref('')
const auth = shallowRef(null)
function signIn(reason = '', resume = null) {
  auth.value = { reason, resume }
}
async function signedIn() {
  const { resume } = auth.value
  auth.value = null
  if (resume) await resume()
}
function submit() {
  const q = keyword.value.trim()
  go(publicTabs.includes(tab.value) ? tab.value : '逛市场')
  searchTerm.value = keyword.value = q
}
function go(name, item = null, notice = '') {
  if (name === '管理' && !me.value.admin) return
  if (!me.value.id && !publicTabs.includes(name)) {
    return signIn(name === '发布' ? '登录后即可发布闲置' : '登录后即可查看' + name, () => go(name,item,notice))
  }
  searchTerm.value = keyword.value = ''
  tab.value = name
  draft.value = item
  message.value = notice
  revision.value++
  window.scrollTo(0,0)
}
let timer
watch(message, value => {
  clearTimeout(timer)
  if (value) timer = setTimeout(() => { message.value = '' }, 5500)
})
onUnmounted(() => clearTimeout(timer))
onErrorCaptured(error => {
  message.value = error.message
  return false
})
</script>

<template>
  <div class="workspace">
    <header class="site-header" :class="{browsing:publicTabs.includes(tab)}">
      <div class="wrap mast">
        <button class="wordmark" @click="go('猜你喜欢')"><img src="/sprout.svg" alt="">林间集</button>
        <nav aria-label="主导航" class="main-nav">
          <button v-for="(page,i) in publicTabs" :key="page" :aria-current="tab===page?'page':undefined"
            @click="go(page)">{{ i ? '逛市场' : '首页' }}</button>
        </nav>
        <form class="global-search" role="search" @submit.prevent="submit">
          <Icon name="search" :size="20"/>
          <input type="search" v-model="keyword" aria-label="搜索全市场" placeholder="搜索教材、自行车、台灯…">
          <t-button type="submit" shape="round">搜索</t-button>
        </form>
        <nav class="tools" aria-label="交易与账户">
          <button v-for="[page,icon] in [['消息','chat'],['购物车','cart']]" :key="page" :aria-label="page"
            :aria-current="tab===page?'page':undefined" @click="go(page)">
            <Icon :name="icon" :size="21"/><i v-if="page==='消息' && unread" class="dot"/><span>{{ page }}</span>
          </button>
          <button v-if="me.admin" aria-label="管理" :aria-current="tab==='管理'?'page':undefined" @click="go('管理')"><Icon name="admin"/><span>管理</span></button>
          <t-button shape="round" class="publish" aria-label="发布闲置" @click="go('发布')"><Icon name="plus" :size="20"/>发布闲置</t-button>
          <button v-if="me.id" class="account" aria-label="个人中心" @click="go('个人中心')">
            <b class="avatar">{{Array.from(me.nick)[0]}}</b><span class="clip">{{me.nick}}</span>
          </button>
          <t-button v-else class="sign-in" shape="round" variant="outline" @click="signIn()"><Icon name="user" :size="18"/>登录</t-button>
        </nav>
      </div>
    </header>
    <div class="wrap desk">
      <nav v-if="inTrade" class="breadcrumb" aria-label="面包屑">
        <button @click="go('个人中心')">个人中心</button><Icon name="arrow" :size="14"/>{{tab}}
      </nav>
      <aside v-if="message" class="row toast" role="status">
        {{ message }}<button @click="message = ''" aria-label="关闭提示"><Icon name="close"/></button>
      </aside>
      <main class="content-area">
        <component v-if="pages[tab]" :is="pages[tab]" :key="revision"
          v-bind="tab === '发布' ? {draft} : tab==='消息' ? {contact:draft} : {}" @go="go" />
        <Market v-else :term="searchTerm" @clear="keyword=searchTerm=''" :key="revision" :tab="tab" @go="go" @login="signIn" />
      </main>
    </div>
    <nav class="mobile-nav" aria-label="底部导航">
      <button v-for="[page,label,icon] in mobileTabs" :key="page" :class="'mobile-'+icon"
        :aria-current="tab===page || (page==='个人中心' && inTrade) ? 'page' : undefined"
        :aria-label="page==='发布'?'发布闲置':label" @click="go(page)">
        <span><Icon :name="icon" :size="icon==='plus'?27:22"/><i v-if="page==='消息' && unread" class="dot"/></span>
        {{label}}
      </button>
    </nav>
    <LoginForm v-if="auth" :reason="auth.reason" @close="auth=null" @success="signedIn"/>
  </div>
</template>
