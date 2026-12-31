// Run from the project root. Pass the WCC output file to also validate compiled event bindings.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {request}=require('../mini/api')
const app={session:null}
let market,login,launch,render
const calls=[]
const item={id:1,title:'蓝色通勤自行车',category:'出行',price:80,ver:2,state:'LIVE',seller:2}
const event=dataset=>({currentTarget:{dataset}})
if(process.argv[2]){
 const ctx={window:{},console,__WXML_GLOBAL__:{ops_cached:{},ops_set:{},ops_init:{},debuginfo_set:{}}}
 vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),ctx)
 render=ctx.$gwx('./pages/market/index.wxml')
}
function check(){
 if(!render)return
 const tree=render(market.data)
 function visit(n){
  if(!n||typeof n!=='object')return
  for(const [name,val] of Object.entries(n.attr||{})){
   if(/^(bind|catch)/.test(name))assert.equal(typeof market[val],'function',val)
   if(name==='src'&&String(val).startsWith('/assets/'))assert(fs.existsSync('mini'+val),val)
  }
  ;(n.children||[]).forEach(visit)
 }
 visit(tree)
 return JSON.stringify(tree)
}
global.getApp=()=>app
global.getCurrentPages=()=>[{route:'pages/market/index'},{route:'pages/login/index'}]
global.wx={
 request(opts){
  const path=new URL(opts.url).pathname
  calls.push({path,data:opts.data,auth:opts.header.Authorization})
  const data={
   '/user/login':{id:3,token:'test'},'/user/me':{id:3,nick:'小赵',score:100,verified:true},
   '/recommend/feed':[item],'/goods/list':[item],'/goods/detail':item,'/search/find':[item],
   '/goods/marks':opts.data.type==='cart'?[item,{...item,id:4,state:'SOLD'}]:[],
   '/goods/mark':'','/trade/buy':{state:'BUSY'},'/trade/orders':[{item:1,rid:'abc',amount:80,state:'PAID',uid:3}],
   '/user/inbox':{chat:[],notes:[{id:1,body:'商品审核通过'}]},'/goods/mine':[]
  }
  assert(Object.hasOwn(data,path),path)
  opts.success({statusCode:200,data:data[path]})
 },
 navigateTo({url}){launch=url},navigateBack(){launch='back'},reLaunch({url}){launch=url},
 showToast(){},getStorageSync(){return {}}
}
function page(name){
 let obj
 global.Page=o=>{obj=o;o.setData=(v,cb)=>{Object.assign(o.data,v);if(cb)cb()}}
 const file=require.resolve('../mini/pages/'+name+'/index')
 delete require.cache[file]
 require(file)
 return obj
}
async function start(){
 calls.length=0
 app.session=null
 market=page('market')
 market.connect=()=>{}
 login=page('login')
 await market.onLoad()
 market.onShow()
 assert.deepEqual(calls.map(c=>c.path),['/recommend/feed'])
 assert(!calls[0].auth)
 assert(market.data.ready)
 const body=check()
 if(body)assert(body.includes('校园精选')&&body.includes('登录'))
}
async function authorize(){
 assert.match(launch,/^\/pages\/login\/index\?reason=/)
 login.onShow()
 await login.login({detail:{value:{id:'3',code:'demo'}}})
 assert.equal(launch,'back')
 await market.onShow()
 assert.equal(market.data.id,3)
 check()
}
;(async()=>{
 assert.equal(require('../mini/app.json').pages[0],'pages/market/index')
 await start()
 for(const path of ['goods/mine','goods/marks','user/me','trade/orders','user/inbox'])await assert.rejects(request(path),/请先登录/)
 await assert.rejects(request('goods/list',{},true),/请先登录/)
 assert.equal(calls.length,1)
 await market.filter(event({cat:'出行'}))
 market.editQuery({detail:{value:'自行车'}})
 await market.search()
 await market.view(event({index:0}))
 check()
 await market.buy()
 assert(calls.every(c=>!c.auth))
 market.onShow() // Cancel login
 assert.equal(market.data.selected.id,1)
 assert(!market.intent)
 await market.buy()
 await authorize()
 assert.equal(market.data.submitted,'自行车')
 assert.equal(market.data.selected.id,1)
 assert(!calls.some(c=>c.path==='/trade/buy'))
 await market.buy()
 assert.equal(calls.filter(c=>c.path==='/trade/buy').length,1)
 await market.load('购物车')
 assert.equal(market.data.cartCount,1)
 assert.equal(market.data.cartTotal,'80.00')
 check()
 await market.load('订单')
 assert.equal(market.data.rows[0].title,item.title)
 market.filterOrders(event({state:'DONE'}))
 assert.equal(market.data.rows.length,0)
 check()
 for(const tab of ['我的','个人资料','发布','消息','收藏','我发布的']){await market.load(tab);check()}
 for(const type of ['fav','cart']){
  await start()
  await market.view(event({index:0}))
  await market.mark(event({type}))
  await authorize()
  const writes=calls.filter(c=>c.path==='/goods/mark')
  assert.deepEqual(writes,[{path:'/goods/mark',data:{id:1,type,add:true},auth:'test'}])
 }
 for(const name of ['发布','消息','我的','购物车']){
  await start()
  await market.navigate(event({name}))
  assert.equal(calls.length,1)
  await authorize()
  assert.equal(market.data.tab,name)
 }
 console.log('PASS guest routes, login, search context, explicit purchase confirmation, marks, cart, filters and protected tabs')
})().catch(e=>{console.error(e);process.exitCode=1})
