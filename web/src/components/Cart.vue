<script setup>
import { computed } from 'vue'
import ProductImage from './ProductImage.vue'
import Icon from './Icon.vue'
import { money, productStates } from '../display.js'
const props=defineProps({ items:Array, busy:Boolean })
defineEmits(['detail','mark','buy','chat','market'])
const available=computed(()=>props.items.filter(x=>x.state==='LIVE'))
const total=computed(()=>available.value.reduce((sum,x)=>sum+Math.round(x.price*100),0)/100)
</script>

<template>
  <div class="cart-layout">
  <div class="panel basket">
    <div class="table-wrap">
      <table aria-label="购物车商品">
        <thead><tr><th>商品信息</th><th>卖家</th><th>价格</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td><div class="listing"><ProductImage :item="item"/>
              <div><button class="text-button" :disabled="item.state!=='LIVE'" @click="$emit('detail',item)">{{ item.title }}</button>
                <small>{{ item.category }} · #{{ item.id }}</small>
              </div></div></td>
            <td><span class="row"><Icon name="user" :size="16"/>{{ item.sellerNick || '卖家' }} #{{ item.seller }}</span></td>
            <td class="amount">{{ money(item.price) }}</td>
            <td><span :class="['badge',item.state==='LIVE'?'green':'gray']">{{ productStates[item.state] }}</span></td>
            <td><div class="actions row">
              <t-button :disabled="busy||item.state!=='LIVE'" @click="$emit('buy',item)">立即抢购</t-button>
              <button @click="$emit('chat',item)">议价</button>
              <button class="danger" :disabled="busy" @click="$emit('mark',item,'cart')">移除</button>
            </div></td>
          </tr>
          <tr v-if="!items.length"><td colspan="5"><div class="empty"><Icon name="cart" :size="36"/>购物车还是空的
            <t-button @click="$emit('market')">去逛市场</t-button></div></td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <aside class="panel cart-total">
    <h3><Icon name="cart"/>购物车概览</h3>
    <div class="row spread">全部商品<b>{{ items.length }} 件</b></div>
    <div class="row spread">在售商品<b>{{ available.length }} 件</b></div>
    <div class="row spread total">在售合计<strong>{{ money(total) }}</strong></div>
    <small>每件闲置单独下单。购买前可以先和卖家沟通价格及交接地点。</small>
  </aside>
  </div>
</template>
<style scoped>
.cart-layout{display:grid;grid-template-columns:minmax(0,1fr) 284px;align-items:start;gap:22px}
.cart-total{padding:24px;font-size:14px}
.cart-total h3{display:flex;align-items:center;gap:9px}
.cart-total h3 svg{color:var(--brand)}
.cart-total div{margin:14px 0;color:var(--muted)}
.cart-total b{color:var(--ink)}
.total{border-top:1px dashed #c8d9d1;padding-top:15px}
.basket .cover{width:78px;height:78px}
@media(max-width:1200px){.cart-layout{grid-template-columns:100%}}
</style>
