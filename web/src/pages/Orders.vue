<script setup>
import { ref, computed, onMounted } from 'vue'
import TRate from 'tdesign-vue-next/es/rate/index.mjs'
import { api, me, message, report } from '../store.js'
import { money, stamp } from '../display.js'
import ProductImage from '../components/ProductImage.vue'
import DataTable from '../components/DataTable.vue'
import Icon from '../components/Icon.vue'

const emit = defineEmits(['go'])
const orders = ref([])
const states = { UNPAID:'待支付', PAID:'待交接', DONE:'已完成', CANCELLED:'已取消' }
const tones = { UNPAID:'amber', PAID:'blue', DONE:'green', CANCELLED:'gray' }
const columns = [['title','商品信息'],['rid','订单编号'],['peer','交易对象'],['amount','金额'],['created','下单时间'],['state','订单状态'],['actions','操作',1]]
const loading = ref(true)
const role = ref('全部订单')
const filter = ref('')
const query = ref('')
const busy = ref(false)
const rows = computed(() => orders.value.filter(x =>
  (role.value==='全部订单' || role.value===x.role) && (!filter.value || x.state===filter.value) &&
  [x.title,x.rid,x.item,x.peer,x.otherId].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
async function load() {
  loading.value=true
  try {
    const data=await api.get('trade/orders')
    // Older deployments return order IDs without listing metadata.
    const byId=new Map()
    if (data.some(x=>!x.title)) {
      const sources=await Promise.allSettled([api.get('goods/mine'),api.get('goods/list')])
      for(const source of sources) {
        if(source.status==='fulfilled') for(const item of source.value) byId.set(item.id,item)
      }
    }
    orders.value=data.map(x=>{
      const product=byId.get(x.item)
      const mine=x.uid===me.value.id
      const otherId=mine?x.seller:x.uid
      return {...x, mine, otherId, role:mine?'我买的':'我卖的',
        photo:x.photo ?? product?.photo, category:x.category ?? product?.category,
        title:x.title || product?.title || '商品 #'+x.item, peer:(mine?x.sellerNick:x.buyerNick) || '用户 #'+otherId,
        id:x.item, amount:Number(x.amount)}
    })
  } finally { loading.value=false }
}
onMounted(load)
async function step(rid,action) {
  if (busy.value) return
  if (action==='cancel' && !window.confirm('确认取消这笔订单？')) return
  if (action==='finish' && !window.confirm('已收到商品并确认交接？')) return
  busy.value=true
  try {
    await api.post('trade/step',{rid,action})
    message.value='订单已更新'
    await load()
  } finally { busy.value=false }
}
const panel=ref(null)
const reviewing=ref(null)
const stars=ref(5)
const body=ref('')
const reviewError=ref('')
function review(order){
  reviewing.value=order
  stars.value=5
  body.value=reviewError.value=''
  panel.value.showModal()
}
async function submitReview(){
  if(busy.value || !body.value.trim() || !stars.value) return
  busy.value=true
  try {
    await api.post('trade/review',{rid:reviewing.value.rid,stars:stars.value,body:body.value.trim()})
    panel.value.close()
    message.value='已提交评价'
  } catch(error) {
    reviewError.value=error.message
  } finally {busy.value=false}
}
</script>

<template>
  <section>
    <div class="row spread page-title">
      <h2>我的订单</h2>
      <t-button variant="outline" @click="load" :loading="loading"><Icon name="refresh"/>刷新订单</t-button>
    </div>
    <div class="panel orders">
      <div class="tabs">
        <button v-for="name in ['全部订单','我买的','我卖的']" :key="name" :class="{current:role===name}" @click="role=name">
          {{ name }}<span>{{ orders.filter(x=>name==='全部订单'||x.role===name).length }}</span>
        </button>
      </div>
      <div class="row spread toolbar">
        <div class="statuses row" role="group" aria-label="按状态筛选">
          <button v-for="(label,value) in {'':'全部状态',...states}" :key="value" :aria-pressed="filter===value" @click="filter=value">{{ label }}</button>
        </div>
        <label class="find"><Icon name="search"/><input type="search" v-model="query" placeholder="搜索商品、订单编号或用户" aria-label="搜索订单"></label>
      </div>
      <DataTable :rows="rows" :columns="columns" row-key="rid" label="订单列表" initial="created" descending
        :loading="loading" :empty="filter||query?'没有符合条件的订单':'暂时没有订单'">
        <template #default="{item:x}">
          <td><div class="listing"><ProductImage :item="x"/><div><b>{{ x.title }}</b><small>{{ x.role }} · #{{ x.item }}</small></div></div></td>
          <td class="rid">{{ x.rid }}</td>
          <td><button class="text-button" @click="emit('go','消息',{id:x.item,title:x.title,seller:x.otherId,nick:x.peer})"><Icon name="chat" :size="15"/>{{ x.peer }}</button></td>
          <td class="amount">{{ money(x.amount) }}</td>
          <td>{{ stamp(x.created) }}</td><td><span class="badge" :class="tones[x.state]">{{ states[x.state] || x.state }}</span></td>
          <td>
            <div v-if="x.mine && x.state!=='CANCELLED'" class="actions row">
              <template v-if="x.state==='UNPAID'">
                <t-button :disabled="busy" @click="step(x.rid,'pay')">模拟支付</t-button>
                <button :disabled="busy" @click="step(x.rid,'cancel')">取消</button>
              </template>
              <button v-if="x.state==='PAID'" class="primary" :disabled="busy" @click="step(x.rid,'finish')">确认交接</button>
              <button v-if="x.state==='DONE'" @click="review(x)">评价</button>
              <button v-if="['PAID','DONE'].includes(x.state)" @click="report(x.item,'DISPUTE')">申请纠纷处理</button>
            </div>
            <small v-else>{{ x.state==='UNPAID'?'等待买家支付':x.state==='PAID'?'等待买家确认':'—' }}</small>
          </td>
        </template>
        <template #empty><button v-if="!orders.length" @click="emit('go','逛市场')">去逛市场</button></template>
      </DataTable>
    </div>
    <dialog ref="panel" aria-labelledby="review-title" @cancel="busy && $event.preventDefault()">
      <form v-if="reviewing" class="review" @submit.prevent="submitReview">
        <h2 id="review-title">评价交易</h2>
        <p>{{ reviewing.title }} · {{ reviewing.peer }}</p>
        <div class="row">交易评分 <t-rate v-model="stars" :allow-half="false" :disabled="busy"/> {{stars}} 分</div>
        <textarea v-model="body" rows="4" maxlength="300" aria-label="评价内容" placeholder="说说这次交易体验…" required/>
        <small v-if="reviewError" class="danger" role="alert">{{reviewError}}</small>
        <div class="row end">
          <button type="button" :disabled="busy" @click="panel.close()">取消</button>
          <t-button type="submit" :loading="busy" :disabled="!body.trim() || !stars">提交评价</t-button>
        </div>
      </form>
    </dialog>
  </section>
</template>
<style scoped>
.statuses button{font-size:14px;border:0;border-radius:20px;padding:7px 14px;color:var(--muted)}
.statuses button[aria-pressed=true]{background:var(--mint);color:var(--brand);font-weight:600}
.review{display:grid;gap:16px}
.review h2,.review p{margin:0}
.review p{color:var(--muted)}
@media(max-width:730px){
 .statuses{gap:3px;width:100%;overflow:auto;flex-wrap:nowrap}
 .statuses button{font-size:12px;padding:6px;flex-shrink:0}
}
</style>
