// Run from project root: node test/mini-auth.cjs [compiled WXML file]
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { issue } = require('../reset-code.cjs')
const app = {session:null}
let page
global.getApp = () => app
global.Page = obj => {
  page = obj
  obj.setData = values => Object.assign(obj.data,values)
}
const urls = [], calls = []
let status = 200
global.wx = {
  reLaunch({url}) { urls.push(url) },
  navigateTo({url}) { urls.push(url) },
  request(opts) {
    const path = new URL(opts.url).pathname
    calls.push(path)
    if (path === '/user/reset-password') assert(!opts.header.Authorization)
    const data = {
      '/user/login': {id:3, token:'mock'},
      '/user/me': {id:3, nick:'买家'},
      '/recommend/feed': [],
      '/user/reset-password': status === 200 ? '' : {message:'验证码已失效'}
    }
    assert(path in data)
    opts.success({statusCode:status, data:data[path]})
  }
}
let compile
if (process.argv[2]) {
  const ctx = {window:{},console,__WXML_GLOBAL__:{ops_cached:{},ops_set:{},ops_init:{},debuginfo_set:{}}}
  vm.runInNewContext(fs.readFileSync(process.argv[2],'utf8'),ctx)
  compile = ctx.$gwx
}
function load(name) {
  require('../mini/pages/'+name+'/index.js')
  return page
}
function check(name, obj) {
  if (!compile) return
  const tree = compile('./pages/'+name+'/index.wxml')(obj.data)
  function visit(n) {
    if (!n || typeof n !== 'object') return
    for (const [attr,value] of Object.entries(n.attr||{})) {
      if (attr.startsWith('bind')) assert.equal(typeof obj[value],'function',value)
    }
    ;(n.children||[]).forEach(visit)
  }
  visit(tree)
  if(name==='login')assert.equal(JSON.stringify(tree).includes('忘记密码'),obj.data.showForm)
}
;(async()=>{
  const login=load('login'), recover=load('recover'), market=load('market')
  market.connect=()=>{}
  login.onShow()
  check('login',login)
  assert(login.data.showForm)
  login.forgot()
  assert.equal(urls.pop(),'/pages/recover/index')
  recover.onLoad()
  check('recover',recover)
  const submit=(fields)=>recover.reset({detail:{value:fields}})
  const form={id:'3',pin:'123456',password:'mockNew',confirm:'mockNew'}
  for(const wrong of [{id:'5'},{pin:'7'},{confirm:'mismatch'},{password:'xa',confirm:'xa'}]){
    await submit({...form,...wrong})
    assert(recover.data.error)
  }
  assert.equal(calls.length,0)
  status=409
  await submit(form)
  assert(!recover.data.done && recover.data.error)
  status=200
  await Promise.all([submit(form),submit(form)])
  assert.equal(calls.length,2)
  assert(recover.data.done)
  assert(!app.session)
  check('recover',recover)
  recover.back()
  assert.equal(urls.pop(),'/pages/login/index')
  await login.login({detail:{value:{id:'3',code:'mockNew'}}})
  assert.equal(urls.pop(),'/pages/market/index')
  const session=app.session
  login.onShow()
  assert.equal(urls.pop(),'/pages/market/index')
  assert(!login.data.showForm && session===app.session)
  check('login',login)
  await market.onLoad()
  assert.equal(market.data.tab,'猜你喜欢')
  assert.deepEqual(calls.slice(-2),['/user/me','/recommend/feed'])
  market.backToLogin()
  login.onShow()
  assert(!app.session && login.data.showForm)
  const pin=issue('3','docker',(_,args,opts)=>{
    assert.deepEqual(args.slice(-3),['SETEX','demo:reset:3','300'])
    assert(/^[1-9][0-9]{5}:5$/.test(opts.input))
    assert(!args.join(' ').includes(opts.input))
    return {status:0,stdout:'OK\n'}
  })
  assert.equal(pin.length,6)
  assert.throws(()=>issue('5','docker'))
  assert.throws(()=>issue('1','docker',()=>({status:1})))
  console.log('PASS home, logout, validation, duplicate reset, failure, success and desktop code format')
})().catch(e=>{console.error(e); process.exitCode=1})
