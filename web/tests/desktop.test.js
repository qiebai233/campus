import test from 'node:test'
import assert from 'node:assert/strict'
import { sorted } from '../src/display.js'
import { groupMessages } from '../src/inbox.js'

test('表格按数值和编号排序，空值置后且不修改原记录', () => {
  const rows = [{ amount:10, rid:'A10' }, { amount:null, rid:'A11' }, { amount:2.5, rid:'A2' }]
  assert.deepEqual(sorted(rows,'amount',1).map(r=>r.amount), [2.5,10,null])
  assert.deepEqual(sorted(rows,'amount',-1).map(r=>r.amount), [10,2.5,null])
  assert.deepEqual(sorted(rows,'rid',1).map(r=>r.rid), ['A2','A10','A11'])
  assert.deepEqual(rows.map(r=>r.rid), ['A10','A11','A2'])
})

test('系统通知始终置顶，提醒分类并按账号已读位置计数', () => {
  const [empty] = groupMessages({},3)
  assert.equal(empty.key,'system')
  assert.equal(empty.unread,0)
  const [system] = groupMessages({notes:[
    {id:6,body:'订单 abc PAID'}, {id:5,body:'校园认证通过'}, {id:4,body:'商品已上架'}
  ]},3,{system:5})
  assert.equal(system.unread,1)
  assert.deepEqual(system.items.map(n=>n.title), ['交易提醒','校园认证','商品审核'])
  assert.match(system.preview,/买家已支付.*abc/)
})

test('同一联系人的不同商品共用会话，私信按时间正序且发出的消息不算未读', () => {
  const threads = groupMessages({chat:[
    {id:10,sender:3,recipient:2,peerNick:'小林',item:4,body:'好'},
    {id:9,sender:4,recipient:3,item:1,body:'还有吗'},
    {id:8,sender:2,recipient:3,peerNick:'小林',item:4,itemTitle:'台灯',body:'有'},
    {id:7,sender:2,recipient:3,peerNick:'小林',item:2,body:'你好'}
  ]},3,{'user-2':7,'user-4':9})
  assert.deepEqual(threads.map(t=>t.key), ['system','user-2','user-4'])
  assert.deepEqual(threads.map(t=>t.unread), [0,1,0])
  assert.equal(threads[1].preview,'我：好')
  assert.deepEqual(threads[1].items.map(m=>m.id),[7,8,10])
  assert.equal(threads[1].items[1].product,'台灯')
  assert.equal(threads[1].items[2].mine,true)
})
