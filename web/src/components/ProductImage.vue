<script setup>
import { computed, ref, watch } from 'vue'
const props = defineProps({ item: Object })
const samples = {
  1: ['蓝色通勤自行车','/commute.jpg'],
  2: ['数据结构 第三版','/structures.png'],
  3: ['可折叠台灯','/study.jpg'],
  4: ['自行车锁','/cable.jpg']
}
const src = computed(() => {
  const {photo,id,title,category} = props.item
  if (photo) return photo
  const sample = samples[id]
  if (sample && sample[0] === title) return sample[1]
  return category === '教材' ? '/books.jpg' : ''
})
const failed = ref(false)
watch(src, () => { failed.value = false })
</script>

<template>
  <img v-if="src && !failed" class="cover" :src="src" :alt="item.title + (item.photo ? '' : '（示意图）')"
    loading="lazy" referrerpolicy="no-referrer" @error="failed = true">
  <div v-else class="cover">{{ item.category || '暂无图片' }}</div>
</template>