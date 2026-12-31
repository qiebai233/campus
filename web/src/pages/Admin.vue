<script setup>
import { ref, computed, onMounted } from 'vue'
import { api, message } from '../store.js'
import { stamp, money } from '../display.js'
import Icon from '../components/Icon.vue'
import DataTable from '../components/DataTable.vue'
import ProductImage from '../components/ProductImage.vue'

defineEmits(['go'])
const queue = ref({ stats:{}, people:[], goods:[], cases:[] })
const groups = {
  people: { title:'校园认证', path:'user/audit', sort:'created', icon:'user',
    cols:[['uid','用户编号'],['realname','申请人'],['student_no','学号'],['created','申请时间'],['state','状态',1]] },
  goods: { title:'商品审核', path:'goods/audit', sort:'created', icon:'box',
    cols:[['title','商品信息'],['category','分类'],['seller','卖家'],['price','价格'],['created','发布时间']] },
  cases: { title:'举报与纠纷', path:'user/judge', sort:'id', icon:'admin',
    cols:[['id','案件编号'],['kind','类型'],['item','涉及商品'],['reporter','发起人'],['target','被举报人'],['reason','事由',1]] }
}
const kind = ref('people')
const query = ref('')
const loading = ref(true)
const busy = ref(false)
const decision = ref(null)
const panel = ref(null)
const group = computed(() => groups[kind.value])
const columns = computed(() => [...group.value.cols,['actions','操作',1]])
const total = computed(() => Object.keys(groups).reduce((n,k)=>n+queue.value[k].length,0))
const metrics = computed(() => [
  ['待处理',total.value,'orders','amber'],['已成交订单',queue.value.stats.completed,'check','green'],
  ['商品浏览',queue.value.stats.views,'eye','blue'],['推荐曝光',queue.value.stats.impressions,'chart','purple']
])
const rows = computed(() => queue.value[kind.value].filter(x =>
  [...Object.values(x), x.kind==='DISPUTE'?'纠纷':x.kind==='REPORT'?'举报':''].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())))
function select(key) { kind.value=key; query.value='' }
async function load(first = false) {
  loading.value = true
  try {
    queue.value = await api.get('user/queue')
    if (first === true) select(Object.keys(groups).find(k => queue.value[k].length) || 'people')
  } finally { loading.value=false }
}
onMounted(() => load(true))
function ask(item, pass) {
  decision.value = { item, pass, kind:kind.value }
  panel.value.showModal()
}
async function confirm() {
  if (busy.value) return
  const {item,pass,kind:key} = decision.value
  busy.value=true
  try {
    await api.post(groups[key].path, {id:item.id ?? item.uid,pass})
    panel.value.close()
    message.value='审核结果已提交'
    await load()
  } catch (e) {
    panel.value.close()
    message.value=e.message
  } finally { busy.value=false }
}
</script>

<template>
  <section class="admin">
    <div class="page-title row spread">
      <h2>管理中心</h2>
      <t-button variant="outline" @click="load()" :loading="loading"><Icon name="refresh"/>刷新数据</t-button>
    </div>
    <div class="metrics">
      <div v-for="[label,value,icon,tone] in metrics" :key="label" class="metric">
        <span class="metric-icon" :class="tone"><Icon :name="icon" :size="23"/></span>
        <div><small>{{ label }}</small><b>{{ value == null ? '—' : Number(value).toLocaleString() }}</b></div>
      </div>
    </div>
    <div class="queue">
      <nav class="panel queues" aria-label="审核任务">
        <h3>审核队列</h3>
        <button v-for="(g,key) in groups" :key="key" :class="{current:kind===key}" @click="select(key)">
          <Icon :name="g.icon"/>{{ g.title }} <span>{{ queue[key].length }}</span>
        </button>
      </nav>
      <div class="panel">
      <div class="toolbar row spread">
        <h3>{{ group.title }} <small>待处理 {{ queue[kind].length }} 项</small></h3>
        <label class="find"><Icon name="search"/><input v-model="query" type="search" aria-label="搜索审核记录" placeholder="搜索编号、名称或关键词"></label>
      </div>
      <DataTable :key="kind" :rows="rows" :columns="columns" :initial="group.sort"
        :row-key="kind==='people'?'uid':'id'" :label="group.title" :loading="loading" :icon="group.icon"
        :empty="query ? '没有匹配的记录' : '暂无待处理的'+group.title">
        <template #default="{item:x}">
          <template v-if="kind==='people'">
            <td>#{{ x.uid }}</td><td><b>{{ x.realname }}</b><small>{{ x.nick }}</small></td>
            <td>{{ x.student_no }}</td><td>{{ stamp(x.created) }}</td><td><span class="badge amber">待审核</span></td>
          </template>
          <template v-else-if="kind==='goods'">
            <td><div class="listing"><ProductImage :item="x"/><div><b>{{ x.title }}</b><small>#{{ x.id }}</small></div></div></td>
            <td>{{ x.category }}</td><td>{{ x.sellerNick }} #{{ x.seller }}</td>
            <td class="amount">{{ money(x.price) }}</td><td>{{ stamp(x.created) }}</td>
          </template>
          <template v-else>
            <td>#{{ x.id }}</td><td><span class="badge amber">{{ x.kind==='DISPUTE'?'纠纷':'举报' }}</span></td>
            <td>{{ x.itemTitle }} #{{ x.item }}</td><td>{{ x.reporterNick }} #{{ x.reporter }}</td>
            <td>{{ x.targetNick }} #{{ x.target }}</td><td class="reason-cell">{{ x.reason }}</td>
          </template>
          <td><div class="actions row">
            <t-button @click="ask(x,true)">{{ kind==='cases'?'判定成立':'通过' }}</t-button>
            <button class="danger" @click="ask(x,false)">驳回</button>
          </div></td>
        </template>
      </DataTable>
      </div>
    </div>
    <dialog ref="panel" @cancel="busy && $event.preventDefault()">
      <template v-if="decision">
        <h2>确认{{ decision.pass ? (kind==='cases'?'判定成立':'通过') : '驳回' }}？</h2>
        <p>{{ group.title }} #{{ decision.item.id ?? decision.item.uid }}</p>
        <template v-if="kind==='goods'">
          <ProductImage :item="decision.item" :key="decision.item.id"/>
          <h3>{{ decision.item.title }} · {{ money(decision.item.price) }}</h3><p>{{ decision.item.detail }}</p>
        </template>
        <p v-else-if="kind==='people'">{{ decision.item.realname }} · {{ decision.item.student_no }}</p>
        <template v-else>
          <p>{{ decision.item.reason }}</p>
          <p v-if="decision.pass" class="danger">将扣减用户 #{{ decision.item.target }} 的信用分，最多 {{ decision.item.kind==='DISPUTE'?20:10 }} 分。</p>
        </template>
        <div class="row end"><button :disabled="busy" @click="panel.close()">返回</button>
          <t-button :theme="decision.pass?'primary':'danger'" :loading="busy" @click="confirm">确认提交</t-button></div>
      </template>
    </dialog>
  </section>
</template>

<style scoped>
.queue{display:grid;grid-template-columns:220px minmax(0,1fr);align-items:start;gap:20px}
.queues{padding:14px;display:grid;gap:6px}
.queues h3{margin:6px 12px 10px}
.queues button{border:0;justify-content:flex-start;gap:10px;padding:12px;font-size:14px}
.queues span{margin-left:auto;font-size:12px;min-width:23px;border-radius:12px;background:#f1f5f3}
.queues .current{background:var(--mint);color:var(--brand);font-weight:700}
.queues .current span{background:white}
.metric:first-child{background:var(--forest);color:white}
.metric:first-child small{color:#ceede2}
.metric:first-child .metric-icon{color:var(--sun);background:#ffffff1c}
@media(max-width:1120px){
 .queue{grid-template-columns:100%;gap:12px}
 .queues{display:flex;overflow:auto;padding:10px}
 .queues h3{display:none}
 .queues button{white-space:nowrap;flex:none}
}
</style>
