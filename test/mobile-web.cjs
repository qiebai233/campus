// Run with Playwright and Edge. Preview swaps in local dist and keeps Docker's public API.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const path=require('node:path')
const out='.test-output/mobile'
fs.mkdirSync(out,{recursive:true})
const preview=process.argv.includes('--preview')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const issues=[]
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>issues.push(e.message))
  await p.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url())
   if(req.method()!=='GET'){issues.push(url.pathname);return r.abort()}
   if(preview&&!url.pathname.startsWith('/api/')){
     const f=path.resolve('web/dist','.'+(url.pathname==='/'?'/index.html':url.pathname))
     if(f.startsWith(path.resolve('web/dist')+path.sep)&&fs.existsSync(f))return r.fulfill({path:f})
   }
   return r.continue()
  })
  const click=name=>p.getByRole('button',{name,exact:true}).first().tap()
  const snap=async name=>{
    await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))))
    await p.waitForTimeout(220)
    await p.screenshot({path:out+'/'+name+'.png'})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow')
  }
  await p.goto('http://127.0.0.1:5174/')
  await p.waitForSelector('.product')
  for(const width of [320,375,430,390]){
    await p.setViewportSize({width,height:width===320?620:844})
    await snap('home-'+width)
    assert.equal(await p.locator('.mobile-nav button:visible').count(),5)
  }
  for(const label of ['登录','我的','发布闲置','消息','购物车']){
    await click(label);await p.waitForSelector('#account')
    if(label==='登录')await snap('login')
    await click('关闭登录')
  }
  await click('逛市场')
  await p.waitForSelector('.product')
  await p.locator('.item-link').first().tap()
  await p.waitForSelector('.purchase')
  await snap('detail')
  await click('立即抢购')
  await p.waitForSelector('#account')
  await click('关闭登录')
  assert(await p.locator('.purchase').isVisible())
  await click('关闭详情')
  await click('首页'); await p.waitForSelector('.promo')
  assert.deepEqual(issues,[])
  console.log('PASS mobile navigation, guest access, login, detail, cancellation and 320–430px layouts')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
