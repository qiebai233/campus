function timeLabel(value, short = false) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 16).replace('T', ' ')
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const clock = pad(date.getHours()) + ':' + pad(date.getMinutes())
  if (short && date.toDateString() === now.toDateString()) return clock
  const month = pad(date.getMonth() + 1) + '/' + pad(date.getDate())
  const day = date.getFullYear() === now.getFullYear() ? month : date.getFullYear() + '/' + month
  return short ? day : day + ' ' + clock
}

function noticeTitle(body) {
  if (/订单|交接|支付|库存|交易完成/.test(body)) return '交易提醒'
  if (/信用分|案件/.test(body)) return '信用与举报'
  if (/认证/.test(body)) return '校园认证'
  if (/商品|上架/.test(body)) return '商品审核'
  return '系统提醒'
}

function systemText(body) {
  return body.replace(/^订单 (\S+) PAID$/, '买家已支付，等待交接。订单号 $1')
    .replace(/^订单 (\S+) DONE$/, '买家已确认交接。订单号 $1')
}

// 接口按 id 从新到旧返回。只在设备上保存每个账号的已读位置，不保存私信内容。
function groupMessages(inbox, uid, seen = {}) {
  const notes = inbox.notes || []
  const system = {
    key: 'system', name: '系统通知', system: true, items: [], unread: 0,
    preview: notes.length ? systemText(notes[0].body) : '交易、审核和信用提醒会显示在这里',
    time: notes.length ? timeLabel(notes[0].created, true) : '',
    latest: notes.length ? notes[0].id : 0
  }
  for (const x of notes) {
    const body = systemText(x.body)
    if (x.id > (seen.system || 0)) system.unread++
    system.items.push({ id: x.id, body, title: noticeTitle(body), time: timeLabel(x.created) })
  }
  const groups = [system]
  const people = new Map()
  for (const x of inbox.chat || []) {
    const mine = x.sender === uid
    const other = mine ? x.recipient : x.sender
    const key = 'user-' + other
    if (!people.has(key)) {
      const name = x.peerNick || '用户 ' + other
      const peer = {
        key, name, system: false, initial: Array.from(name)[0], items: [], unread: 0,
        preview: (mine ? '我：' : '') + x.body, time: timeLabel(x.created, true), latest: x.id
      }
      people.set(key, peer)
      groups.push(peer)
    }
    const thread = people.get(key)
    if (!mine && x.id > (seen[key] || 0)) thread.unread++
    thread.items.push(Object.assign({}, x, {
      mine, time: timeLabel(x.created), product: x.itemTitle || '商品 #' + x.item
    }))
  }
  for (const peer of people.values()) peer.items.reverse()
  return groups
}

function profile(me) {
  const history = (me.creditHistory || []).map(x => ({
    id: x.case_id, change: x.delta, time: timeLabel(x.created),
    title: x.kind === 'DISPUTE' ? '交易纠纷成立' : '举报核实成立'
  }))
  const eligible = !!me.verified && me.score >= 60
  const reason = []
  if (!me.verified) reason.push('尚未通过校园认证')
  if (me.score < 60) reason.push('信用分低于 60 分')
  return Object.assign({}, me, {
    initial:Array.from(me.nick||'同')[0],history, eligible, percent: Math.min(100, Math.max(0, me.score)),
    status: eligible ? '已通过校园认证，当前可以发布闲置。' : reason.join('，') + '，暂时不能发布闲置。'
  })
}
module.exports = { groupMessages, profile }
