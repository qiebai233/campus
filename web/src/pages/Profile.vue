<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, me, message, logout } from '../store.js'
import Icon from '../components/Icon.vue'

defineEmits(['go'])
const links = [
  ['我发布的','我发布的','box','管理闲置'],
  ['订单','我的订单','orders','查看交易进度'],
  ['收藏','我的收藏','heart','查看收藏商品'],
  ['购物车','购物车','cart','查看待购商品']
]
const editing = ref(false)
const nick = ref('')
const busy = ref(false)
const submitted = ref(false)
const identity = reactive({ name: '', no: '' })
async function refresh() {
  const account = await api.get('user/me')
  if (account.id === me.value.id) me.value = account
}
onMounted(refresh)

async function save(rename) {
  if (busy.value) return
  busy.value = true
  try {
    if (rename) {
      await api.post('user/nickname', { nick: nick.value })
      editing.value = false
      message.value = '昵称已更新'
    } else {
      await api.post('user/verify', identity)
      identity.no = identity.name = ''
      submitted.value = true
      message.value = '已提交认证，请等待审核'
    }
    await refresh()
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <article class="profile">
    <div class="page-title row spread">
      <h2>个人中心</h2>
      <div class="row end">
        <t-button v-if="me.admin" @click="$emit('go','管理')"><Icon name="admin"/>管理中心</t-button>
        <t-button variant="outline" @click="logout"><Icon name="exit"/>退出登录</t-button>
      </div>
    </div>
    <header class="person">
      <span class="monogram" aria-hidden="true">{{ Array.from(me.nick)[0] }}</span>
      <div class="bio">
        <div class="row">
          <h2>{{ me.nick }}</h2>
          <span class="tag"><Icon :name="me.admin ? 'admin' : 'user'" :size="15"/>{{ me.admin ? '管理员' : '校园用户' }}</span>
        </div>
        <p>账号 {{ me.id }}　·　{{ me.verified ? '已认证' : '未认证' }}</p>
        <button v-if="!editing" @click="nick=me.nick; editing=true"><Icon name="edit" :size="15"/>修改昵称</button>
        <form v-else class="row" @submit.prevent="save(true)">
          <input v-model.trim="nick" class="grow" aria-label="新昵称" placeholder="昵称（1 至 16 个字）" required @keydown.esc="editing=false">
          <button class="primary" :disabled="busy || !nick || Array.from(nick).length>16 || nick===me.nick">保存</button>
          <button type="button" :disabled="busy" @click="editing=false">取消</button>
        </form>
      </div>
    </header>
    <section class="shortcuts" aria-label="常用入口">
      <button v-for="[page,label,icon,hint] in links" :key="page" @click="$emit('go',page)">
        <span class="tile"><Icon :name="icon" :size="23"/></span>
        <span>{{ label }}<small>{{ hint }}</small></span>
        <Icon name="arrow" :size="16"/>
      </button>
    </section>
    <div class="details">
      <section>
        <h3><Icon name="chart"/>我的信用</h3>
        <div class="summary">
          <div class="meter" :style="{'--pct':Math.min(100, Math.max(0,me.score))+'%'}"><span>{{ me.score }}<small>信用分</small></span></div>
          <div><b>{{ me.score >= 60 ? '信用分已达发布要求' : '信用分不足，暂时无法发布' }}</b><p>发布闲置需通过校园认证，且信用分至少为 60 分。交易纠纷或举报经核实后可能扣分。</p></div>
        </div>
      </section>
      <section>
        <h3><Icon name="admin"/>校园认证</h3>
        <div v-if="me.verified || submitted" class="summary">
          <div class="seal"><Icon :name="me.verified ? 'admin' : 'orders'" :size="44"/></div>
          <div><b>{{ me.verified ? '已通过校园认证' : '认证申请已提交' }}</b>
            <p>{{ me.verified ? '当前账号已完成实名审核，发布闲置时无需重复认证。' : '请等待管理员审核。' }}</p>
          </div>
        </div>
        <form v-else class="apply" @submit.prevent="save(false)">
          <small>仅供演示，请使用虚构姓名和测试学号。</small>
          <label>模拟姓名<input v-model.trim="identity.name" maxlength="40" required></label>
          <label>测试学号<input v-model.trim="identity.no" maxlength="32" required></label>
          <t-button type="submit" :loading="busy" :disabled="!identity.name || !identity.no">提交审核</t-button>
        </form>
      </section>
    </div>
  </article>
</template>
<style scoped>
.profile {display:grid;gap:20px;margin:auto}
.page-title{margin:0}
.profile h2,.profile h3,.profile p{margin:0}
.profile section,.person{background:white;border:1px solid var(--line);border-radius:18px;overflow:hidden}
.person{display:flex;align-items:center;gap:22px;min-height:202px;padding:32px 4%;background:#ccf6ea;isolation:isolate;position:relative}
.person:after{content:"";position:absolute;inset:0 0 0 auto;width:55%;z-index:-1;background:url(/campus-fair.webp) center right / auto 115% no-repeat;mask-image:linear-gradient(90deg,transparent,#000 33%)}
.monogram{display:grid;place-items:center;background:var(--brand);color:#fff;width:88px;aspect-ratio:1;flex:none;border:4px solid white;border-radius:50%;font-size:34px;box-shadow:0 5px 18px #125a421a}
.bio{width:min(62%,440px);overflow-wrap:anywhere}
.bio p{font-size:14px;color:var(--forest);margin:5px 0 12px}
.bio button{font-size:13px;padding:5px 11px}
.tag{font-size:12px;background:white;color:var(--ink);padding:3px 10px;border-radius:24px;display:inline-flex;gap:5px;align-items:center}
.shortcuts{display:grid;grid-template-columns:repeat(4,1fr);padding:16px}
.shortcuts button{border:0;justify-content:flex-start;padding:14px 8%;gap:14px;text-align:left;min-width:0}
.shortcuts button>svg{margin-left:auto;color:#82958d}
.shortcuts small{display:block;margin-top:2px}
.tile{display:grid;place-items:center;width:48px;height:48px;flex:none;background:var(--mint);color:var(--brand);border-radius:15px}
.shortcuts button:nth-child(2) .tile{color:#a16722;background:#fff1da}
.shortcuts button:nth-child(3) .tile{color:#c55b50;background:#ffebe6}
.shortcuts button:nth-child(4) .tile{color:#446d96;background:#e6f1fc}
.details{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}
.details section{padding:24px 26px}
.details h3{display:flex;align-items:center;gap:10px;padding-bottom:16px;border-bottom:1px solid var(--line)}
.details h3 svg{color:var(--ink)}
.summary{display:flex;align-items:center;gap:20px;min-height:148px;padding-top:18px}
.summary p{font-size:14px;color:#696970;margin-top:6px}
.seal,.meter{flex:none;width:104px;height:104px;display:grid;place-items:center;background:var(--mint);color:var(--brand);border-radius:50%}
.meter{background:conic-gradient(var(--brand) var(--pct),#eeeef1 0)}
.meter span{display:grid;place-content:center;background:white;width:90px;height:90px;border-radius:50%;font-size:30px;font-weight:bold;text-align:center;line-height:1.25}
.apply{margin-top:16px;display:grid;gap:12px}
.apply label{display:grid;gap:4px;font-size:14px}
.apply button{justify-self:start}
@media(max-width:1150px){
.shortcuts button{flex-direction:column;gap:6px;text-align:center;padding:10px 0}
.shortcuts button>svg,.shortcuts small{display:none}
.details section{padding:20px}
.summary{gap:14px}
.person:after{width:48%;background-size:auto 100%}
}
@media(max-width:940px){.details{grid-template-columns:1fr}.summary{min-height:124px}}
@media(max-width:650px){
.profile,.details{gap:14px}
.person:after{display:none}
.person{padding:22px 18px;gap:14px;background-image:none;min-height:145px}
.monogram{width:60px;font-size:24px}
.bio{width:calc(100% - 74px)}.bio input{flex-basis:100%}
.bio h2{font-size:21px}
.shortcuts{padding:9px 4px}
.shortcuts button{font-size:13px}
.tile{height:40px;width:40px}
.seal,.meter{width:80px;height:80px}
.meter span{width:68px;height:68px;font-size:23px}
}
</style>
