<script setup>
import ProductCard from '../components/ProductCard.vue'
import Icon from '../components/Icon.vue'
import { reactive, ref } from 'vue'
import { api, categories, me } from '../store.js'

const props = defineProps({ draft: Object })
const emit = defineEmits(['go'])
const item = props.draft || {}
const form = reactive({
  id: item.id || 0, category: item.category || '教材', title: item.title || '',
  detail: item.detail || '', price: item.price || '', photo: item.photo || ''
})
const photoPreview = ref(form.photo)
const busy = ref(false)
async function save() {
  if (busy.value) return
  busy.value = true
  try {
    await api.post('goods/save', form)
    emit('go', '我发布的', null, '已提交商品审核')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="publish-page">
  <article class="sheet panel">
    <h2>{{ draft ? '编辑商品' : '发布闲置' }}</h2>
    <div class="empty" v-if="!me.verified || me.score < 60">
      <Icon name="admin" :size="40"/>
      发布前需完成校园认证，信用分至少为 60。
      <button @click="emit('go', '个人中心')">前往个人中心</button>
    </div>
    <form v-else class="fields" @submit.prevent="save">
      <label>商品标题<input v-model.trim="form.title" required maxlength="70" placeholder="想转让什么？"></label>
      <label>商品说明<textarea v-model.trim="form.detail" required maxlength="500" rows="4" placeholder="说说新旧程度、使用情况和方便交接的地点…"></textarea></label>
      <div class="pair"><label>分类<select v-model="form.category"><option v-for="c in categories" :key="c">{{ c }}</option></select></label>
      <label>价格（元）<input v-model="form.price" required type="number" min="0.01" max="99999999.99" step="0.01" placeholder="0.00"></label></div>
      <label>图片地址（选填）<input v-model.trim="form.photo" @change="photoPreview=$event.target.validity.valid ? form.photo : ''" type="url" maxlength="500" pattern="https://.+" placeholder="HTTPS 图片链接（选填）"></label>

      <small>通过校园认证且信用分不低于 60 分的用户可以发布。审核通过后商品将在市场展示。</small>
      <t-button type="submit" size="large" :loading="busy">提交商品审核</t-button>
    </form>
  </article>
  <aside v-if="me.verified && me.score>=60">
    <h3>商品卡片预览</h3>
    <div inert>
      <ProductCard tab="预览" :item="{...form, photo:photoPreview,title:form.title||'商品标题',detail:form.detail||'商品说明',seller:me.id,state:'LIVE',price:form.price||0}"/>
    </div>
    <p>建议使用实拍图，并在商品说明中写清新旧程度、瑕疵和交接地点。</p>
  </aside>
  </div>
</template>
<style scoped>
.publish-page{display:flex;justify-content:center;gap:32px;align-items:flex-start}
.sheet{width:min(100%,700px);max-width:none;margin:0;padding:32px}
.fields{gap:18px}
.fields label{font-weight:600;font-size:14px}
.fields input,.fields textarea,.fields select{font-weight:400;padding:12px}
.pair{display:grid;gap:20px;grid-template-columns:1fr 1fr}
aside{width:300px;flex-shrink:0}
aside p{color:var(--muted);font-size:14px;margin:16px 4px}
@media(max-width:860px){aside{display:none}.sheet{padding:20px}}
</style>
