const assert = require('node:assert/strict')
const { groupMessages, profile } = require('../mini/pages/market/inbox')
const uid = 4
const fixture = {
  me: { id: 4, nick: '新同学', score: 100, verified: false, creditHistory: [] },
  notes: [
    { id: 8, body: '「蓝色通勤自行车」已模拟支付，请与卖家约好交接时间。', created: '2026-12-30T14:03:00+08:00' },
    { id: 6, body: '「蓝色通勤自行车」订单已生成，请在 15 分钟内模拟支付。', created: '2026-12-30T14:00:00+08:00' }
  ],
  chat: [
    { id: 5, sender: 2, recipient: 4, peerNick:'小林', body:'可以，下午三点在图书馆门口见吧。', item:1, itemTitle:'蓝色通勤自行车', created: '2026-12-30T14:02:00+08:00' },
    { id: 4, sender: 4, recipient: 2, peerNick:'小林', body:'今天下午可以当面交接吗？', item:1, itemTitle:'蓝色通勤自行车', created: '2026-12-30T14:01:00+08:00' },
    { id: 2, sender: 3, recipient: 4, peerNick:'小赵', body:'台灯还在的，附充电线。', item:3, created: '2026-12-29T09:30:00+08:00' }
  ]
}
async function test(){
  const groups=groupMessages(fixture,uid,{system:6})
  assert.deepEqual(groups.map(x=>x.name),['系统通知','小林','小赵'])
  assert.equal(groups[0].unread,1)
  assert.equal(groups[0].items[0].title,'交易提醒')
  assert.deepEqual(groups[1].items.map(x=>x.id),[4,5])
  assert.equal(groups[1].unread,1)
  assert.equal(groups[1].items[0].mine,true)
  assert.equal(groupMessages({},4).length,1)
  assert.equal(profile(fixture.me).eligible,false)
  assert.equal(profile({...fixture.me,verified:true,score:60}).eligible,true)
  assert.equal(profile({...fixture.me,verified:true,score:59}).eligible,false)
  assert.equal(profile({...fixture.me,creditHistory:[{kind:'DISPUTE',delta:-20}]}).history[0].change,-20)
  let page,updates=0
  const app={session:{id:uid,token:'mock'}},storage={}
  global.getApp=()=>app
  global.Page=obj=>{page=obj;obj.setData=(data,cb)=>{Object.assign(obj.data,data);if(cb)cb()}}
  global.wx={
    request(opts){
      const path=new URL(opts.url).pathname
      if(path==='/user/nickname'){
        assert.deepEqual(Object.keys(opts.data),['nick'])
        updates++
        if(opts.data.nick==='小林')return opts.success({statusCode:409,data:{message:'昵称已被使用'}})
        return opts.success({statusCode:200,data:{...fixture.me,nick:opts.data.nick}})
      }
      opts.success({statusCode:200,data:({'/user/me':fixture.me,'/recommend/feed':[],'/user/inbox':fixture})[path]})
    },
    showToast(){},getStorageSync:k=>storage[k],setStorageSync:(k,v)=>{storage[k]=v}
  }
  require('../mini/pages/market/index.js')
  page.connect=()=>{}
  await page.onLoad()
  await page.load('消息')
  page.openThread({currentTarget:{dataset:{key:'system'}}})
  assert.equal(page.data.conversation.items.length,2)
  assert.equal(storage['linjian:inbox:read:4'].system,8)
  page.closeThread()
  await page.load('消息')
  assert.equal(page.data.threads[0].unread,0)
  assert(page.data.unread)
  await page.load('个人资料')
  page.editNick()
  const save=nick=>page.saveNick({detail:{value:{nick}}})
  await save('   ')
  assert.equal(updates,0)
  await save('小林')
  assert(page.data.nickError && page.data.me.nick==='新同学')
  await save('  松果  ')
  assert.equal(page.data.me.nick,'松果')
  assert.equal(page.data.me.id,uid)
  console.log('PASS inbox groups, unread markers, 60-point boundary, credit history, nickname validation and update')
}
module.exports = fixture
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
