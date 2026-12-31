<script setup>
import { computed, ref, watch } from 'vue'
import TPagination from 'tdesign-vue-next/es/pagination/index.mjs'
import { sorted } from '../display.js'
import Icon from './Icon.vue'
const props = defineProps({
  rows: Array, columns: Array, initial: String, descending: Boolean, rowKey: String,
  empty: String, label: String, loading: Boolean, icon: { type:String, default:'orders' }
})
const field = ref(props.initial)
const direction = ref(props.descending ? -1 : 1)
const page = ref(1)
const limit = 8
const visible = computed(() => sorted(props.rows, field.value, direction.value).slice((page.value-1)*limit, page.value*limit))
watch(() => props.rows, () => { page.value = 1 })
function sortBy(key) {
  direction.value = field.value === key ? -direction.value : 1
  field.value = key
  page.value = 1
}
</script>

<template>
  <div class="table-wrap">
    <table :aria-label="label">
      <thead><tr>
        <th v-for="[key,title,fixed] in columns" :key="key"
          :aria-sort="field === key ? (direction===1 ? 'ascending':'descending') : undefined">
          <span v-if="fixed">{{ title }}</span>
          <button v-else class="sort" @click="sortBy(key)">{{ title }}
            <span v-if="field === key">{{ direction===1 ? '↑':'↓' }}</span>
            <Icon v-else name="sort" :size="13"/>
          </button>
        </th>
      </tr></thead>
      <tbody>
        <tr v-for="item in visible" :key="item[rowKey]"><slot :item="item"/></tr>
        <tr v-if="!visible.length"><td :colspan="columns.length">
          <div class="empty"><Icon :name="icon" :size="34"/>{{ loading ? '正在加载…' : empty }}<slot v-if="!loading" name="empty"/></div>
        </td></tr>
      </tbody>
    </table>
  </div>
  <footer class="pager row spread">
    <small>共 {{ rows.length }} 条记录</small>
    <t-pagination v-model:current="page" :page-size="limit" :total="rows.length"
      :show-page-size="false" :total-content="false" :max-page-btn="5"/>
  </footer>
</template>
