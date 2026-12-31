<script setup>
import ProductImage from './ProductImage.vue'
import Icon from './Icon.vue'
import { me } from '../store.js'
import { money, productStates } from '../display.js'
defineProps({item:Object,tab:String,liked:Boolean})
defineEmits(['detail','mark','edit'])
</script>
<template>
  <article class="product">
    <button class="item-link" @click="$emit('detail')" :aria-label="'查看'+item.title">
      <span class="image-area">
        <ProductImage :item="item"/>
        <span v-if="item.state!=='LIVE'" class="state-label">{{productStates[item.state]}}</span>
        <small v-if="!item.photo && (item.id<=4||item.category==='教材')" class="sample">示意图</small>
      </span>
      <span class="product-body">
        <b>{{item.title}}</b>
        <span class="summary-line">{{item.detail || item.category}}</span>
        <span class="price-line"><strong><em>¥</em>{{money(item.price).slice(1)}}</strong><t-tag variant="light" theme="primary" size="small">{{item.category}}</t-tag></span>
      </span>
    </button>
    <button v-if="item.seller!==me.id && (item.state==='LIVE'||tab==='收藏')" class="like" :class="{liked}"
      :aria-pressed="liked" :aria-label="liked?'取消收藏':'收藏'" @click="$emit('mark','fav')"><Icon name="heart" :size="20"/></button>
    <button v-if="tab==='我发布的' && ['LIVE','REVIEW','REJECTED'].includes(item.state)" class="edit-item" @click="$emit('edit')">编辑</button>
  </article>
</template>
