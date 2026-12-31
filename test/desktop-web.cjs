// Run from the project root with Playwright and Edge installed. No trade writes.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const origin='http://127.0.0.1:5174'
const preview=process.argv.includes('--preview')
const out='.test-output/desktop'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 let wsConnected=false
 const sessions=[]
 p.on('websocket',ws=>sessions.push(ws))
 p.on('websocket', socket=>{if(socket.url().includes('/ws?')) wsConnected=true})
 const errors=[], blocked=[], requests=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',msg=>{if(msg.type()==='error' && !preview) errors.push(msg.text().replace(/\?t=[\w-]+/g,''));if(msg.type()==='error') console.log('console', msg.text().replace(/\?t=[\w-]+/g,'').slice(0,300))})
 await p.route(preview?'**/*':'**/api/**',route=>{
   const r=route.request(),url=new URL(r.url())
   if(url.origin!==origin)return route.abort()
   if(url.pathname.startsWith('/api/')){
     requests.push(url.pathname)
     if(r.method()!=='GET' && !['/api/user/login','/api/user/ticket'].includes(url.pathname)){
       blocked.push(url.pathname)
       return route.abort()
     }
   } else if(preview) {
     const file=path.resolve('web/dist','.'+(url.pathname==='/'?'/index.html':url.pathname))
     if(file.startsWith(path.resolve('web/dist')+path.sep)&&fs.existsSync(file))return route.fulfill({path:file})
   }
   return route.continue()
 })
 const btn=name=>p.getByRole('button',{name,exact:true}).first()
 const click=name=>btn(name).click()
 const wait=selector=>p.locator(selector).first().waitFor()
 async function shot(name){
   await p.waitForFunction(()=> !document.querySelector('.page-title button:disabled') && !document.body.innerText.includes('正在加载'))
   await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode().catch(()=>{}))))
   console.log(name,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
   await p.screenshot({path:out+'/'+name+'.png',fullPage:true})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 async function login(id){
   await p.fill('#account',String(id))
   await p.fill('#password',process.env['DEMO_INITIAL_'+id] || '')
   await p.locator('.entry button[type=submit]').click()
   await wait('.account')
 }
 try{
   await p.goto(origin);await wait('.product');await shot('home')
   assert.equal(await p.locator('dialog').count(),0)
   for(const width of [1024,390,1280]){
     await p.setViewportSize({width,height:800});await shot('home-'+width)
   }
   for(const label of ['购物车','消息','发布闲置','登录','收藏']){
     await click(label);await wait('#account')
     if(label==='登录'){
       await shot('login');await click('忘记密码？');await wait('#pin');await shot('reset');await click('返回登录')
     }
     await p.keyboard.press('Escape')
   }
   await click('校园出行');await wait('.product');await click('价格')
   await p.fill('.global-search input','自行车');await click('搜索');await wait('.results');await wait('.product')
   await p.locator('.item-link').first().click();await wait('.purchase');await shot('detail')
   for(const label of ['议价','加购','举报']){
     await click(label);await wait('#account');await p.keyboard.press('Escape')
   }
   assert(!requests.some(x=>x.includes('marks')||x.includes('/user/')))
   await click('立即抢购');await login(3);await wait('.purchase');await shot('after-login')
   assert(!requests.some(x=>x.includes('trade/buy')))
   await click('议价');await wait('.composer');await shot('chat')
   if(!preview)assert(sessions.some(ws=>!ws.isClosed()),'实时连接已关闭')
   await click('购物车');await wait('.basket');await shot('cart')
   await click('个人中心');await wait('.profile');await shot('profile')
   await p.locator('.shortcuts button').nth(1).click();await wait('.orders table');await shot('orders')
   await click('待支付');await click('全部状态')
   await click('个人中心')
   await p.locator('.shortcuts button').nth(2).click()
   await wait('.collection-bar');await shot('favorites')
   await click('个人中心');await p.locator('.shortcuts button').first().click()
   await wait('.breadcrumb');await shot('mine')
   await click('消息');await wait('.conversation');await shot('messages')
   await click('发布闲置');await wait('.sheet');await shot('publish')
   await click('个人中心');await click('退出登录');await wait('.sign-in')
   await click('登录');await login(1);await click('管理');await wait('.metrics');await shot('admin')
   for(const n of [1,2,0])await p.locator('.queues button').nth(n).click()
   assert(wsConnected);assert.deepEqual(blocked,[]);assert.deepEqual(errors,[])
   console.log('Desktop browser checks passed')
 }catch(e){
   console.error('UI errors',errors,blocked)
   await p.screenshot({path:out+'/failure.png'})
   throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
