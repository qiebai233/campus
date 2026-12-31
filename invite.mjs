import http from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('./.build/invited/', import.meta.url))
const gateway = 'http://127.0.0.1:8080'
const secret = () => randomBytes(18).toString('base64url')
const invites = new Map([['2',secret()],['3',secret()]])
const sessions = new Map()
const tickets = new Map()
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'}
const files = new Map()
for (const file of readdirSync(dir,{recursive:true})) {
  const name = file.replaceAll('\\','/')
  if (/^(assets\/)?[\w.-]+$/.test(name) && types[extname(name)])
    files.set('/'+name,readFileSync(dir+file))
}
if (!files.has('/index.html')) throw Error('Build the invited web app first')
const allowed = new Set(('user/me user/ticket user/inbox user/send user/report user/nickname goods/list goods/detail goods/mark goods/marks goods/save goods/mine trade/orders trade/result trade/buy trade/step trade/review search/find recommend/feed').split(' '))
function send(res,status,body,type='application/json') {
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'})
  res.end(body)
}
async function handle(req,res) {
  const [path,query='']=req.url.split('?')
  if (req.method==='GET') {
    const name=path==='/'?'/index.html':path
    if(files.has(name)) return send(res,200,files.get(name),types[extname(name)])
  }
  const route=path.slice(5)
  const login=route==='user/login' && req.method==='POST'
  if(!path.startsWith('/api/') || !(login || allowed.has(route)) || !['GET','POST'].includes(req.method))
    return send(res,404,'{}')
  const token=sessions.get(req.headers.authorization)
  if(!login && !token) return send(res,401,'{}')
  const opts={method:req.method,headers:{},signal:AbortSignal.timeout(15000),redirect:'error'}
  let id
  if(req.method==='POST'){
    let size=0
    const chunks=[]
    for await (const chunk of req) {
      if((size+=chunk.length)>131072) return send(res,413,'{}')
      chunks.push(chunk)
    }
    const data=new URLSearchParams(Buffer.concat(chunks).toString())
    if(login){
      id=data.get('id')
      if(!invites.has(id) || invites.get(id)!==data.get('code')) return send(res,409,'{}')
      opts.body=new URLSearchParams({id,code:process.env['DEMO_INITIAL_'+id] || ''})
    }else opts.body=data
  }
  if(!login) opts.headers.Authorization=token
  const upstream=await fetch(gateway+'/'+route+(req.method==='GET'?'?'+new URLSearchParams(query):''),opts)
  const body=await upstream.text()
  if(login){
    if(!upstream.ok) return send(res,403,JSON.stringify({message:'该演示账号不可用，请联系邀请人检查本机密码。'}))
    const data=JSON.parse(body)
    if(String(data.id)!==id || !data.token || data.admin) return send(res,403,'{}')
    const key=secret()
    if(sessions.size>=100) sessions.delete(sessions.keys().next().value)
    sessions.set(key,data.token)
    return send(res,200,JSON.stringify({id:data.id,token:key}))
  }
  if(upstream.ok && route==='user/ticket'){
    for(const [ticket,end] of tickets) if(end<Date.now()) tickets.delete(ticket)
    tickets.set(body,Date.now()+30000)
  }
  send(res,upstream.status,body,upstream.headers.get('content-type')||'application/json')
}
const server=http.createServer((req,res)=>handle(req,res).catch(()=>send(res,502,'{"message":"请检查本机网关"}')))
server.on('upgrade',(req,socket,head)=>{
  const match=/^\/ws\?t=([\w-]+)$/.exec(req.url)
  if(!match || !(tickets.get(match[1])>Date.now()) || req.headers.upgrade?.toLowerCase()!=='websocket')return socket.destroy()
  tickets.delete(match[1])
  const upstream=http.request(gateway+req.url,{headers:{Connection:'Upgrade',Upgrade:'websocket','Sec-WebSocket-Version':'13','Sec-WebSocket-Key':req.headers['sec-websocket-key']||''}})
  upstream.on('upgrade',(response,peer,initial)=>{
    socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: '+response.headers['sec-websocket-accept']+'\r\n\r\n')
    if(initial.length)socket.write(initial)
    if(head.length)peer.write(head)
    peer.on('error',()=>socket.destroy())
    socket.on('close',()=>peer.destroy())
    peer.on('close',()=>socket.destroy())
    socket.pipe(peer).pipe(socket)
  })
  socket.on('error',()=>upstream.destroy())
  upstream.on('error',()=>socket.destroy())
  upstream.on('response',r=>{r.resume();socket.destroy()})
  upstream.end()
})
if((await fetch(gateway+'/user/me',{signal:AbortSignal.timeout(4000)})).status!==401)throw Error('Start Docker backend first')
server.listen(5188,'127.0.0.1',()=>{
  console.log('林间集 · 远程测试版  |  请在 VS Code 端口面板仅转发 5188（公共）')
  for(const [id,key] of invites)console.log('账号 '+id+'  临时密码 '+key)
  console.log('仅向受邀者私发各自的临时密码。演示账号需保持初始密码。两小时自动停止，按 Ctrl+C 提前结束。')
  setTimeout(()=>process.exit(0),7200000)
})

