import { stamp as timeLabel } from './display.js'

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
export function groupMessages(inbox, uid, seen = {}) {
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
