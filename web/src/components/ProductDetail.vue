<script setup>
import { ref, onMounted } from 'vue'
import ProductImage from './ProductImage.vue'
import Icon from './Icon.vue'
import { me } from '../store.js'
import { money, productStates, stamp } from '../display.js'
defineProps({ item:Object,liked:Boolean,busy:Boolean,tab:String })
defineEmits(['close','chat','mark','buy','edit','report'])
const panel = ref(null)
onMounted(() => panel.value.showModal())
</script>

<template>
  <dialog ref="panel" @click.self="panel.close()" aria-labelledby="product-title" @close="$emit('close')">
    <button class="dismiss" aria-label="关闭详情" @click="panel.close()"><Icon name="close"/></button>
    <div class="picture">
      <ProductImage :item="item"/>
      <small v-if="!item.photo">未上传实拍图 · 配图仅供参考</small>
    </div>
    <section>
      <div class="row">
        <t-tag theme="primary" variant="light">{{item.category}}</t-tag>
        <small>{{productStates[item.state]}} · 商品 #{{item.id}}</small>
      </div>
      <h2 id="product-title">{{item.title}}</h2>
      <strong>{{money(item.price)}}</strong>
      <div class="description"><b>商品描述</b><p>{{item.detail}}</p></div>
      <small v-if="item.created">{{stamp(item.created)}} 发布</small>
      <div class="row spread seller">
        <span class="row"><span class="avatar"><Icon name="user" :size="20"/></span>{{item.sellerNick || '卖家 #'+item.seller}}</span>
        <button v-if="me.id!==item.seller" class="text-button subtle" @click="$emit('report')">举报</button>
      </div>
      <div v-if="item.seller!==me.id" class="row purchase">
        <button v-if="item.state==='LIVE'||liked" :aria-label="liked?'取消收藏':'收藏'" :class="{liked}" @click="$emit('mark','fav')"><Icon name="heart"/></button>
        <button @click="$emit('chat')"><Icon name="chat"/>议价</button>
        <button v-if="tab==='购物车'||item.state==='LIVE'" @click="$emit('mark','cart')"><Icon name="cart"/>{{tab==='购物车'?'移除':'加购'}}</button>
        <t-button v-if="item.state==='LIVE'" class="grow" :loading="busy" @click="$emit('buy')">立即抢购</t-button>
      </div>
      <button class="primary" v-else-if="['LIVE','REVIEW','REJECTED'].includes(item.state)" @click="$emit('edit')">编辑商品</button>
    </section>
  </dialog>
</template>
<style scoped>
dialog{padding:0;width:min(964px,94%);max-width:none;max-height:90dvh;border:0}
dialog[open]{display:grid;grid-template-columns:1fr 1fr}
.picture{position:relative;background:#eff5f2;align-content:center}
.picture small{position:absolute;bottom:10px;left:12px;color:white;background:#18171b94;padding:3px 8px;border-radius:6px}
.picture .cover{height:min(55vh,470px);margin:0;border-radius:0;object-fit:contain;background:none}
section{display:flex;flex-direction:column;align-items:stretch;min-width:0;padding:38px 28px 26px}
h2{margin:12px 0 8px;font-size:24px}
strong{font-size:31px}
.description{flex:1;margin:20px 0 26px;border-top:1px solid var(--line);padding-top:18px}
section>small{margin-bottom:12px}
p{white-space:pre-wrap;margin:6px 0;color:var(--muted)}
.seller{margin-top:auto;border-top:1px solid var(--line);padding:16px 0;font-size:14px}
.purchase{gap:7px}
.purchase button{min-height:44px;padding:8px clamp(7px,1vw,14px);border-radius:12px;font-weight:600}
@media(max-width:800px){
 dialog[open]{display:block;width:100%;margin:auto auto 0;border-radius:22px 22px 0 0}
 .picture .cover{height:35dvh}
 section{padding:18px 18px calc(18px + env(safe-area-inset-bottom))}
 h2{font-size:20px;margin:5px 0}
 p{margin:10px 0 16px}
 .purchase button{padding:7px 9px;font-size:14px}
 .purchase button:not(:first-child) svg{display:none}
 .description{margin:10px 0}.purchase{position:sticky;bottom:0;background:white;padding:6px 0}
}
</style>
