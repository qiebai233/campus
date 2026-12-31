<script setup>
defineProps({ name: String, size: { type: Number, default: 19 } })
const paths = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  bike:'M2 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M6 16l4-8h6l2 8M8 5h3M10 8V5m4-2h2v5',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  headphones:'M3 15v-3a9 9 0 1 1 18 0v3M3 14q0-2 2-2h3v9H5q-2 0-2-2zM21 14q0-2-2-2h-3v9h3q2 0 2-2z',
  lamp:'M8 3h8l4 11H4zM12 14v7m-5 0h10m0-7v3',
  right:'M3 12h18m-7-7 7 7-7 7',
  home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
  shop:'M4 12v9h16v-9M4 4h16l2 6q-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0-2.5 5-5 0zM9 21v-5h6v5',
  heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
  cart:'M2 3h3l3 13h11l3-10H6M10 19a1 1 0 1 0 .01 2A1 1 0 0 0 10 19M18 19a1 1 0 1 0 .01 2A1 1 0 0 0 18 19',
  orders:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 5h4',
  plus:'M5 12h14M12 5v14',
  box:'m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10m-5-17 10 5',
  chat:'M4 16a10 9 0 1 1 6 4l-7 2zM8 10h8m-8 4h4',
  user:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 7 0 0 1 16 0',
  admin:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  exit:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0M12 3V1',
  refresh:'M20 10A8 8 0 1 0 19 17M20 4v6h-6',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6',
  chart:'M4 3v17h17M9 15v-5m5 5V5m5 10v-3',
  eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  check:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0m5 0 3 3 5-6',
  sort:'M8 4v16m-4-12 4-4 4 4m4-4v16m-4-4 4 4 4-4',
  send:'M3 4l19 8-19 8 3-8zM6 12h15',
  arrow:'m9 5 7 7-7 7', close:'M5 5l14 14M5 19 19 5',
  edit:'M3 21l1-6L17 2l5 5L9 20zm11-16 5 5'
}
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]"/></svg>
</template>
