<script setup>
import { computed, ref, watch, nextTick, onUnmounted } from 'vue'
import { api, me, unread, inboxVersion } from '../store.js'
import { groupMessages } from '../inbox.js'
import Icon from '../components/Icon.vue'

const props=defineProps({contact:Object})
const emit=defineEmits(['go'])
const uid=me.value.id
const key='linjian:read:'+uid
let seen={}
try { seen=JSON.parse(localStorage.getItem(key)) || {} } catch {}
const threads=ref([])
const selected=ref(props.contact?'user-'+props.contact.seller:'system')
const compact=window.matchMedia('(max-width:730px)')
const narrow=ref(compact.matches)
const opened=ref(!!props.contact)
function resize(){narrow.value=compact.matches;if(!narrow.value)read(current.value)}
compact.addEventListener('change',resize)
onUnmounted(()=>compact.removeEventListener('change',resize))
const current=computed(()=>threads.value.find(t=>t.key===selected.value))
const query=ref('')
const unreadOnly=ref(false)
const unreadCount=computed(()=>threads.value.reduce((total,t)=>total+t.unread,0))
const draft=ref({})
const sending=ref(false)
const stream=ref(null)
const loading=ref(true)
const error=ref('')
const itemId=ref(props.contact?.id)
const visible=computed(()=>{
  const q=query.value.trim().toLowerCase()
  const list=unreadOnly.value ? threads.value.filter(t=>t.unread) : threads.value
  if (!q) return list
  return list.filter(t=>[t.name,t.preview,t.key].join(' ').toLowerCase().includes(q) ||
    t.items.some(m=>[m.body,m.product,m.title].join(' ').toLowerCase().includes(q)))
})
const products=computed(()=>{
  const map=new Map()
  for(const m of current.value?.items || []) if (m.item) {
    map.delete(m.item)
    map.set(m.item,m.product)
  }
  if(props.contact && selected.value==='user-'+props.contact.seller) map.set(props.contact.id,props.contact.title)
  return Array.from(map.entries())
})
const draftKey=computed(()=>selected.value+':'+itemId.value)
let seq=0
function read(thread) {
  if(!thread) return
  thread.unread=0
  seen[thread.key]=thread.latest
  try { localStorage.setItem(key,JSON.stringify(seen)) } catch {}
  unread.value=threads.value.some(t=>t.unread>0)
}
async function select(id,reset=true) {
  selected.value=id
  if(!narrow.value || opened.value) read(current.value)
  else unread.value=threads.value.some(t=>t.unread>0)
  if(reset || !products.value.some(([key])=>key===itemId.value)) itemId.value=products.value.at(-1)?.[0]
  await nextTick()
  if(stream.value) stream.value.scrollTop=current.value?.system?0:stream.value.scrollHeight
}
async function load(){
  const n=++seq
  try {
    const inbox=await api.get('user/inbox')
    if(n!==seq) return
    const groups=groupMessages(inbox,uid,seen)
    if(props.contact) {
      const contact=props.contact
      const key='user-'+contact.seller
      if(!groups.some(t=>t.key===key)) {
        const name=contact.nick || contact.sellerNick || '用户 #'+contact.seller
        groups.splice(1,0,{key,name,initial:Array.from(name)[0],items:[],latest:0,unread:0,preview:contact.title})
      }
    }
    threads.value=groups
    error.value=''
    if(!current.value)selected.value='system'
    await select(selected.value,false)
  } catch(e) {
    if(n===seq)error.value=e.message
  } finally { if(n===seq)loading.value=false }
}
watch(inboxVersion,load,{immediate:true})
async function send() {
  const k=draftKey.value
  const body=draft.value[k]?.trim()
  if (!body || !itemId.value || sending.value || current.value?.system) return
  sending.value=true
  try {
    await api.post('user/send',{item:itemId.value,to:Number(selected.value.slice(5)),body})
    draft.value[k]=''
    await load()
  } finally { sending.value=false }
}
function onKey(e) {
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing) {
    e.preventDefault()
    send().catch(e=>{error.value=e.message})
  }
}
</script>

<template>
  <section>
    <div class="page-title row spread"><h2>消息中心<small v-if="unreadCount">{{unreadCount}} 条未读</small></h2><t-button @click="load" variant="outline" :loading="loading"><Icon name="refresh"/>刷新消息</t-button></div>
    <p v-if="error" role="alert" class="danger">{{ error }}</p>
    <div class="panel messaging" :class="{opened}">
      <div class="contacts">
        <label class="find"><Icon name="search"/><input v-model="query" type="search" aria-label="搜索会话" placeholder="搜索联系人或消息"></label>
        <div class="thread-filter row">
          <button v-for="(label,i) in ['全部会话','未读']" :key="label" :aria-pressed="unreadOnly===!!i" @click="unreadOnly=!!i">{{label}}</button>
        </div>
        <div v-if="!visible.length" class="empty">{{ loading?'加载中…':query?'没有匹配的会话':'没有未读消息' }}</div>
        <button v-for="t in visible" :key="t.key" :class="['thread',{picked:(!narrow||opened)&&selected===t.key}]" @click="opened=true; unreadOnly=false; select(t.key)">
          <span :class="['avatar',{official:t.system}]">
            <Icon v-if="t.system" name="bell" :size="23"/><template v-else>{{ t.initial }}</template>
            <i v-if="t.unread">{{ t.unread }}</i>
          </span>
          <span class="grow">
            <span class="row spread"><b class="clip">{{ t.name }}</b><small>{{ t.time }}</small></span>
            <span class="clip preview">{{ t.preview }}</span>
          </span>
        </button>
      </div>
      <div v-if="current" class="conversation">
        <div class="chat-title row">
          <button v-if="narrow" class="text-button" @click="opened=false">‹ 消息</button>
          <b>{{ current.name }}</b><t-tag variant="light" theme="primary">{{ current.system?'系统':'账号 #'+selected.slice(5) }}</t-tag>
        </div>
        <div ref="stream" class="stream">
          <div v-if="!current.items.length" class="empty">
            <Icon :name="current.system?'bell':'chat'" :size="36"/>
            {{ current.system?'暂时没有通知，订单进展和审核结果会出现在这里':'还没有私信，向对方打个招呼吧' }}
          </div>
          <template v-else-if="current.system">
            <article class="notice" v-for="note in current.items" :key="note.id">
              <div class="row spread"><b class="row"><Icon name="bell"/>{{ note.title }}</b><small>{{ note.time }}</small></div>
              <p>{{ note.body }}</p>
              <button v-if="note.title==='交易提醒'" class="text-button" @click="emit('go','订单')">查看订单 <Icon name="arrow" :size="14"/></button>
              <button v-else class="text-button" @click="emit('go',note.title==='商品审核'?'我发布的':'个人中心')">
                {{ note.title==='商品审核'?'我发布的':'个人中心' }} <Icon name="arrow" :size="14"/>
              </button>
            </article>
          </template>
          <div v-else v-for="m in current.items" :key="m.id" :class="['bubble-line',{mine:m.mine}]">
            <span class="avatar">{{ m.mine ? Array.from(me.nick)[0] : current.initial }}</span>
            <div><small>{{ m.time }} · {{ m.product }}</small><p>{{ m.body }}</p></div>
          </div>
        </div>
        <form v-if="!current.system" class="composer" @submit.prevent="send">
          <label>关联商品 <select v-model="itemId" aria-label="关联商品">
            <option v-for="[id,title] in products" :key="id" :value="id">{{ title }} · #{{ id }}</option>
          </select></label>
          <textarea v-model="draft[draftKey]" :disabled="sending" rows="2" maxlength="500" placeholder="输入消息…" aria-label="消息内容" @keydown="onKey"></textarea>
          <div class="row spread"><small>Enter 发送，Shift + Enter 换行</small>
            <t-button type="submit" :loading="sending" :disabled="!draft[draftKey]?.trim()"><Icon name="send" :size="16"/>发送</t-button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.thread-filter{padding:0 16px 14px;border-bottom:1px solid var(--line)}
.thread-filter button{font-size:13px;padding:5px 12px;border:0;border-radius:20px;color:var(--muted)}
.thread-filter [aria-pressed=true]{background:var(--mint);color:var(--brand);font-weight:600}
.thread.picked{box-shadow:inset 3px 0 var(--brand)}
.thread.picked .avatar:not(.official){background:white}
.stream .empty{height:100%;min-height:130px}
.notice .text-button{color:var(--brand)}
</style>
