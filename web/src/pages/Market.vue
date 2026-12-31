<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import ProductCard from '../components/ProductCard.vue'
import ProductDetail from '../components/ProductDetail.vue'
import TSkeleton from 'tdesign-vue-next/es/skeleton/index.mjs'
import { api, categories, message, me, report } from '../store.js'
import { reserve } from '../api.js'

import Cart from '../components/Cart.vue'
import Icon from '../components/Icon.vue'

const props = defineProps({ tab: String, term: String })
const emit = defineEmits(['go','clear','login'])
const items = ref([])
const selected = ref(null)
const busy = ref(false)
const loading = ref(true)
const query = ref('')
const submitted = ref(props.term || '')
const browsing = computed(() => ['猜你喜欢','逛市场'].includes(props.tab))
const category = ref('')
const order = ref('all')
const groups = [['','grid','全部'],['教材','book','教材书籍'],['数码','headphones','数码电子'],['生活','lamp','生活用品'],['出行','bike','校园出行']]
const loadError = ref('')
const home = computed(()=>props.tab==='猜你喜欢' && !submitted.value && !category.value)
const sorts = [['all','综合'],['latest','最新']]
const shown = computed(()=>{
  if(props.tab==='收藏') return favorites.value
  const list = items.value.slice()
  if(order.value==='latest') return list.sort((a,b)=>b.id-a.id)
  if(order.value==='low') return list.sort((a,b)=>a.price-b.price)
  if(order.value==='high') return list.sort((a,b)=>b.price-a.price)
  return list
})
const saved = ref([])
let marksVersion = 0
async function loadSaved() {
  const version = ++marksVersion
  const data = await api.get('goods/marks',{type:'fav'})
  if (version === marksVersion) saved.value = data.map(item=>item.id)
}
watch(()=>me.value.id, (id, previous)=>{
  if(!id || (!browsing.value && props.tab!=='购物车')) return
  if(!previous && home.value && !selected.value && items.value.length) load()
  return loadSaved()
},{immediate:true})
const favorites = computed(() => {
  const list=items.value.filter(x=>(!category.value || x.category===category.value) &&
    (!query.value || x.title.toLowerCase().includes(query.value.trim().toLowerCase())))
  if (order.value==='live') return list.filter(x=>x.state==='LIVE')
  if (order.value==='low') return list.sort((a,b)=>a.price-b.price)
  if (order.value==='high') return list.sort((a,b)=>b.price-a.price)
  return list
})
let latest = 0

async function load() {
  const request = ++latest
  const q = submitted.value
  const market = q ? ['search/find', { q }] : ['goods/list', { category: category.value }]
  const routes = {
    猜你喜欢: q || category.value ? market : ['recommend/feed'],
    逛市场: market,
    我发布的: ['goods/mine'],
    收藏: ['goods/marks', { type: 'fav' }],
    购物车: ['goods/marks', { type: 'cart' }]
  }
  loading.value = true
  loadError.value = ''
  try {
    const data = await api.get(...routes[props.tab])
    if (latest === request) items.value = data
  } catch(error) {
    if (latest === request) loadError.value = error.message
  } finally {
    if (latest === request) loading.value = false
  }
}
onMounted(load)

function filter(value) {
  emit('clear')
  submitted.value = ''
  category.value = value
  query.value = ''
  return load()
}
async function detail(item) {
  selected.value = item.state==='LIVE' ? await api.get('goods/detail', { id:item.id }) : item
}
async function mark(item, type, afterLogin = false) {
  if (!me.value.id) {
    emit('login', type === 'cart' ? '登录后即可加入购物车' : '登录后即可收藏商品', async () => {
      if (item.seller !== me.value.id) await mark(item,type,true)
    })
    return
  }
  selected.value = null
  const add = afterLogin || (type==='cart' ? props.tab!=='购物车' : !(props.tab==='收藏'||saved.value.includes(item.id)))
  // Add is idempotent when a guest signs into an account that already saved the item.
  await api.post('goods/mark', { id: item.id, type, add })
  message.value = add ? (type === 'cart' ? '已加入购物车' : '已收藏') : '已移除'
  if(type==='fav') {
    if (afterLogin) await loadSaved()
    else {
      marksVersion++
      saved.value = add ? [...saved.value,item.id] : saved.value.filter(id=>id!==item.id)
    }
  }
  if (!add && (type==='cart' || props.tab==='收藏')) {
    await load()
  }
}
function flag(item) {
  if (!me.value.id) return emit('login','登录后可在商品详情中提交举报')
  selected.value = null
  return report(item.id,'REPORT')
}
function chat(item) {
  if (!me.value.id) return emit('login','登录后即可与卖家议价',()=>{
    if (item.seller !== me.value.id) chat(item)
  })
  emit('go','消息',item)
}
async function buy(item) {
  if (!me.value.id) return emit('login','登录后，请在商品详情中确认抢购')
  if (busy.value) return
  busy.value = true
  try {
    selected.value=null
    const result = await reserve(api, item, () => { message.value = '已受理，正在确认库存' })
    if (result.state === 'CREATED') {
      emit('go', '订单', null, '订单已生成')
      return
    }
    message.value = {
      BUSY: '商品正被其他人预订',
      PENDING: '仍在处理，请稍后查看订单 ' + result.rid,
      REJECTED: '商品已变化，未生成订单'
    }[result.state] || '请查看订单状态'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section v-if="home" class="promo">
    <img src="/campus-fair.webp" fetchpriority="high" alt="">
    <h1>让闲置，<span>遇见新同学<svg viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true"><path d="M3 12Q99 -9 234 7Q246 11 233 13Q110 6 5 16Q-2 16 3 12" fill="#ffd24d"/></svg></span></h1>
    <p>同校交易，轻松面交，让好物在校园里循环起来</p>
    <t-button shape="round" @click="emit('go','逛市场')">去逛市场 <Icon name="right" :size="17"/></t-button>
  </section>
  <div class="page-title row" :class="{feed:browsing}">
    <h2 v-if="browsing" class="feed-title">
      <svg width="27" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M11 3Q12 13 22 14Q13 15 11 26Q9 16 1 14Q10 12 11 3" fill="#ffc337" stroke="#ffb21d" stroke-linejoin="round"/><path d="M22 0q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6" fill="#079967"/></svg>
      {{ submitted ? '搜索结果' : tab==='猜你喜欢' ? (me.id ? '猜你喜欢' : '校园精选') : '闲置市场' }}</h2>
    <h2 v-else>{{ tab==='收藏'?'我的收藏':tab }} <small v-if="!loading">{{ shown.length }} 件</small></h2>
    <div v-if="browsing" class="categories" role="group" aria-label="商品分类">
      <button v-for="[cat,icon,label] in groups" :key="icon" :aria-pressed="!submitted && category===cat" @click="filter(cat)">
        <Icon :name="icon" :size="17"/>{{ label }}
      </button>
    </div>
    <div v-if="browsing" class="sorters" aria-label="排序">
      <button v-for="[key,name] in sorts" :key="key" :aria-pressed="order===key" @click="order=key">{{name}}</button>
      <button :aria-pressed="order==='low'||order==='high'" @click="order=order==='low'?'high':'low'">价格<Icon v-if="!['low','high'].includes(order)" name="sort" :size="15"/><span v-else>{{order==='low'?'↑':'↓'}}</span></button>
    </div>
    <button v-if="['购物车','收藏','我发布的'].includes(tab)" @click="emit('go','逛市场')"><Icon name="shop"/>逛市场</button>
  </div>
  <div v-if="tab==='收藏'" class="row collection-bar">
    <label class="find"><Icon name="search"/><input type="search" v-model="query" placeholder="搜索收藏的商品" aria-label="搜索收藏"></label>
    <select v-model="category" aria-label="收藏分类"><option value="">全部分类</option>
      <option v-for="c in categories" :key="c">{{ c }}</option></select>
    <select v-model="order" aria-label="收藏排序">
      <option value="all">全部商品</option><option value="live">只看在售</option>
      <option value="low">价格从低到高</option><option value="high">价格从高到低</option>
    </select>
  </div>
  <div v-if="submitted" class="results row">“{{submitted}}”<small v-if="!loading">{{ shown.length }} 件商品</small><button class="text-button" @click="filter('')">清除搜索 <Icon name="close" :size="15"/></button></div>
  <div v-if="loading" class="grid" role="status" aria-label="正在加载商品">
    <t-skeleton v-for="n in 4" :key="n" :row-col="[{height:'200px',width:'100%',borderRadius:'16px'},1,{width:'60%'}]"/>
  </div>
  <div v-else-if="loadError" class="panel empty" role="alert">{{loadError}}<t-button @click="load">重试</t-button></div>
  <Cart v-else-if="tab==='购物车'" :items="items" :busy="busy" @chat="chat" @detail="detail"
    @market="emit('go','逛市场')" @mark="mark" @buy="buy"/>
  <div v-else-if="!items.length || (tab==='收藏'&&!favorites.length)" class="panel empty">
    <Icon :name="tab==='收藏'?'heart':'box'" :size="36"/>
    {{ tab==='收藏'&&!items.length?'还没有收藏，点击商品上的爱心即可收藏':'暂时没有符合条件的商品' }}
    <button v-if="tab==='收藏'&&items.length" @click="query='';category='';order='all'">清除筛选</button>
    <button v-if="browsing && (submitted || category)" @click="filter('')">清除筛选</button>
  </div>
  <div v-else class="grid">
    <ProductCard v-for="item in shown" :liked="tab==='收藏'||saved.includes(item.id)" :key="item.id" :item="item" :tab="tab"
      @detail="detail(item)" @edit="emit('go', '发布', item)" @mark="mark(item, $event)" />
  </div>
  <ProductDetail v-if="selected" :item="selected" :tab="tab" :busy="busy" :liked="tab==='收藏'||saved.includes(selected.id)" @report="flag(selected)" @close="selected=null" @mark="mark(selected,$event)" @chat="chat(selected)" @buy="buy(selected)" @edit="emit('go','发布',selected)" />
</template>
