export const money = value => '¥' + Number(value).toFixed(2)
export function stamp(value, short = false) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).replace('T',' ').slice(0,16)
  const pad = n => String(n).padStart(2,'0')
  const clock = pad(date.getHours()) + ':' + pad(date.getMinutes())
  if (short && date.toDateString() === new Date().toDateString()) return clock
  const day = pad(date.getMonth()+1) + '/' + pad(date.getDate())
  return short ? day : date.getFullYear() + '/' + day + ' ' + clock
}
export const productStates = { REVIEW:'待审核', LIVE:'在售', HELD:'已预订', SOLD:'已售出', REJECTED:'已驳回' }
export function sorted(rows, field, direction) {
  if (!field) return rows
  const collator = new Intl.Collator('zh-CN', { numeric:true })
  return [...rows].sort((a,b) => {
    const x = a[field], y = b[field]
    if (x == null || y == null) return (x == null) - (y == null)
    return direction * (typeof x === 'number' && typeof y === 'number' ? x-y : collator.compare(String(x),String(y)))
  })
}
