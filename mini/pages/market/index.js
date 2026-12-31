const { request, logout, base } = require('../../api')

const { groupMessages, profile } = require('./inbox')
const covers = {
  1:['蓝色通勤自行车','commute.jpg'],2:['数据结构 第三版','structures.png'],
  3:['可折叠台灯','study.jpg'],4:['自行车锁','cable.jpg']
}
function sortItems(items, order) {
  const list=items.slice()
  if (order==='latest') list.sort((a,b)=>b.id-a.id)
  if (order==='low') list.sort((a,b)=>a.price-b.price)
  if (order==='high') list.sort((a,b)=>b.price-a.price)
  return list
}
const labels = {
  UNPAID: '待支付', PAID: '待交接', DONE: '已完成', CANCELLED: '已取消',
  HELD: '已预订', SOLD: '已售出', REVIEW: '审核中', REJECTED: '已驳回', LIVE: '在售'
}
const colors = { 教材: '#f9ebd4', 数码: '#e6eaf4', 生活: '#fcf0c9', 出行: '#deefea' }
function card(item) {
  const sample=covers[item.rid ? item.item : item.id]
  const name=sample && sample[0]===item.title ? sample[1] : item.category==='教材' ? 'books.jpg' : ''

  return Object.assign({}, item, {
    cover: item.photo || (name ? '/assets/' + name : ''),
    amountText: Number(item.rid ? item.amount : item.price).toFixed(2),
    color: colors[item.category] || '#ebf2ec',
    label: labels[item.state] || item.state
  })
}
function toast(title) { wx.showToast({ title, icon: 'none' }) }
function error(err) { toast(err.message || '操作失败，请稍后重试') }
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const publicTabs = ['猜你喜欢', '市场']
const secondary = ['订单', '购物车', '收藏', '个人资料','我发布的']

Page({
  data: {
    ready: false, id: null, me: {}, tab: '猜你喜欢', active: '猜你喜欢',
    navigation: [
      { name: '猜你喜欢', title: '首页', icon: 'home' },
      { name: '市场', title: '逛市场', icon: 'shop' },
      { name: '发布', title: '发布' },
      { name: '消息', title: '消息', icon: 'chat' },
      { name: '我的', title: '我的', icon: 'user' }
    ],
    shortcuts: [
      {name:'我发布的',title:'我发布的',icon:'box'},{name:'订单',title:'我的订单',icon:'orders'},
      {name:'收藏',title:'我的收藏',icon:'heart'},{name:'购物车',title:'购物车',icon:'cart'}
    ],
    groups: [
      {name:'',title:'全部'}, {name:'教材',title:'教材书籍'}, {name:'数码',title:'数码电子'},
      {name:'生活',title:'生活用品'}, {name:'出行',title:'校园出行'}
    ],
    orderFilters: ['', 'UNPAID', 'PAID', 'DONE', 'CANCELLED'].map(state=>({state,title:labels[state]||'全部'})),
    status:'', unreadOnly:false, cartCount:0, cartTotal:'0.00',
    submitted:'', order:'all', saved:{}, draft:{}, verifying:false, sent:false,
    draftCategory: 0, cats: ['出行', '教材', '数码', '生活'], category: '', q: '',
    rows: [], threads: [], conversation: null, unread: false,
    renaming: false, nickError: '', savingNick: false, loading: false, failure: '',
    selected: null, busy: false, sending: false, subpage: false
  },

  async onLoad() {
    const session = getApp().session
    this.version = 0
    if (!session) {
      this.setData({ ready:true })
      return this.load('猜你喜欢')
    }
    return this.enterSession(session)
  },
  onShow() {
    const session = getApp().session
    if (session && session !== this.session) {
      const intent = this.intent
      this.intent = null
      return this.enterSession(session, intent)
    }
    this.intent = null
  },
  login() { this.requireLogin('登录后即可收藏、议价和发布闲置') },
  requireLogin(reason, intent = {}) {
    if (this.intent) return
    this.intent = intent
    wx.navigateTo({
      url: '/pages/login/index?reason=' + encodeURIComponent(reason),
      fail: () => { this.intent = null; toast('登录页未打开，请重试') }
    })
  },
  async enterSession(session, intent) {
    this.session = session
    this.version++
    this.setData({ready:false, failure:''})
    try {
      const me = await request('user/me')
      if (this.closed || session !== getApp().session) return
      if (!me || me.id !== session.id) return logout()
      this.seenKey = 'linjian:inbox:read:' + me.id
      try { this.seen = wx.getStorageSync(this.seenKey) || {} } catch { this.seen = {} }
      this.setData({ready:true, id:me.id, me:profile(me), busy:!!this.data.selected})
      this.connect()
      if (intent && intent.tab) return this.load(intent.tab)
      const selected = this.data.selected
      if (selected) {
        const list = await request('goods/marks',{type:'fav'}).catch(()=>[])
        if (this.closed || session !== getApp().session) return
        const saved = {}
        for (const x of list) saved[x.id] = true
        this.setData({saved,loading:false,busy:false})
      } else {
        await this.load(this.data.tab)
      }
      if (this.closed || session !== getApp().session || !intent || !intent.item) return
      if (intent.item.seller === me.id) return toast('这是你发布的商品')
      if (intent.type === 'buy') return toast('请确认商品后再抢购')
      if (intent.type === 'talk') return this.talk({currentTarget:{dataset:{message:intent.item}}})
      if (intent.type === 'fav' || intent.type === 'cart') {
        return this.updateMark(intent.item, intent.type, true)
      }
    } catch (err) {
      if (!this.closed && session === getApp().session) this.setData({ failure: err.message })
    }
  },
  onUnload() {
    this.closed = true
    this.version++
    clearTimeout(this.timer)
    if (this.ws) this.ws.close()
  },
  signOut() {
    wx.showModal({
      title: '退出登录', content: '退出后可以切换其他账号。', confirmColor: '#09694e',
      success: r => { if (r.confirm) logout() }
    })
  },
  backToLogin() { logout() },
  async connect() {
    if (this.closed || !getApp().session) return
    try {
      const ticket = await request('user/ticket', {}, true)
      if (this.closed || this.session !== getApp().session) return
      const socket = wx.connectSocket({
        url: base.replace(/^http/, 'ws') + '/ws?t=' + encodeURIComponent(ticket),
        complete() {}
      })
      this.ws = socket
      socket.onOpen(() => { if (this.data.tab === '消息') this.load('消息') })
      socket.onMessage(() => {
        if (this.data.tab === '消息') this.load('消息')
        else { this.setData({ unread: true }); toast('收到新私信') }
      })
      socket.onClose(() => this.reconnect())
      socket.onError(() => { if (!this.closed) toast('私信连接异常') })
    } catch { this.reconnect() }
  },
  reconnect() {
    clearTimeout(this.timer)
    if (!this.closed && getApp().session === this.session) {
      this.timer = setTimeout(() => this.connect(), 5000)
    }
  },
  navigate(e) {
    if (this.data.busy || this.data.sending || this.data.savingNick) return
    const name = e.currentTarget.dataset.name
    if (name === '消息') this.setData({ conversation: null, unreadOnly:false })
    if (name === '订单') this.setData({ status:'' })
    if (name === '回退') return this.load(this.previous || '我的')
    if (secondary.includes(name)) this.previous = this.data.tab
    if (name==='市场'||name==='猜你喜欢') this.setData({q:'',category:'',submitted:'',order:'all'})
    if (name==='发布') this.setData({draft:{},draftCategory:0})
    if (wx.pageScrollTo) wx.pageScrollTo({scrollTop:0,duration:0})
    return this.load(name)
  },
  retry() { return this.load(this.data.tab) },
  async load(tab, openKey) {
    if (this.closed) return
    if (!getApp().session && !publicTabs.includes(tab)) {
      const reason = {发布:'登录后即可发布闲置',消息:'登录后即可查看消息',购物车:'登录后即可查看购物车',我的:'登录后即可查看个人中心'}
      return this.requireLogin(reason[tab] || '请先登录', {tab})
    }
    const version = ++this.version
    const subpage = secondary.includes(tab)
    this.setData({
      tab, subpage, active: subpage ? (this.previous || '我的') : tab,
      loading: this.data.tab !== '消息' || tab !== '消息',
      rows: [], failure: '', selected: null, renaming: false, nickError: '',
      conversation: tab === '消息' ? this.data.conversation : null,
      threads: tab === '消息' ? this.data.threads : []
    })
    const { submitted, category } = this.data
    const market = submitted ? ['search/find',{q:submitted}] : ['goods/list',{category}]
    const routes = {
      猜你喜欢: submitted || category ? market : ['recommend/feed'],
      市场: market, 我发布的: ['goods/mine'],
      购物车: ['goods/marks', { type: 'cart' }],
      收藏: ['goods/marks', { type: 'fav' }],
      订单: ['trade/orders'], 消息: ['user/inbox'], 我的: ['user/me'], 个人资料: ['user/me']
    }
    try {
      if (tab === '发布') {
        const me=await request('user/me')
        if(!this.closed&&version===this.version)this.setData({me:profile(me)})
        return
      }
      const [path, params] = routes[tab]
      const result = await request(path, params)
      if (version !== this.version || this.closed) return
      if (tab === '消息') {
        const key = openKey || (this.data.conversation && this.data.conversation.key)
        this.showThreads(groupMessages(result, this.data.id, this.seen), key)
      } else if (tab === '我的' || tab === '个人资料') this.setData({ me: profile(result) })
      else {
        if (tab === '订单' && result.some(x=>!x.title)) {
          const listings = await Promise.all(['goods/mine','goods/list'].map(p=>request(p).catch(()=>[])))
          if (version !== this.version || this.closed) return
          const products = new Map(listings[0].concat(listings[1]).map(x=>[x.id,x]))
          for (const x of result) {
            const item = products.get(x.item)
            if (!x.title && item) Object.assign(x,{title:item.title, category:item.category, photo:item.photo})
          }
        }
        this.original = result.map(card)
        if (tab === '购物车') {
          const available = result.filter(x=>x.state==='LIVE')
          const cents = available.reduce((total,x)=>total+Math.round(x.price*100),0)
          this.setData({cartCount:available.length,cartTotal:(cents/100).toFixed(2)})
        }
        if (tab === '订单') return this.applyStatus(this.data.status)
        const browse = tab==='市场'||tab==='猜你喜欢'
        this.setData({rows:browse ? sortItems(this.original,this.data.order) : this.original})
        if (this.data.id && result.length && (browse||tab==='收藏'||tab==='购物车')) {
          const list=tab==='收藏'?result:await request('goods/marks',{type:'fav'}).catch(()=>[])
          if(version!==this.version||this.closed)return
          const saved={}
          for(const x of list)saved[x.id]=true
          this.setData({saved})
        }
      }
    } catch (err) {
      if (version === this.version && !this.closed) this.setData({ failure: err.message })
    } finally {
      if (version === this.version && !this.closed) this.setData({ loading: false })
    }
  },
  filterOrders(e) { this.applyStatus(e.currentTarget.dataset.state) },
  applyStatus(status) {
    const rows = status ? this.original.filter(x=>x.state===status) : this.original
    this.setData({status, rows})
  },
  toggleUnread(e) { this.setData({unreadOnly:e.currentTarget.dataset.filter==='unread'}) },
  showThreads(threads, key) {
    const conversation = threads.find(x => x.key === key) || null
    if (conversation) {
      this.seen[key] = conversation.latest
      conversation.unread = 0
      try { wx.setStorageSync(this.seenKey, this.seen) } catch { /* 本次仍可使用已读标记 */ }
    }
    this.setData({ conversation, threads, unread: threads.some(x => x.unread > 0) }, () => {
      if (!wx.pageScrollTo) return
      const scrollTop = conversation && !conversation.system ? 100000 : 0
      wx.pageScrollTo({ scrollTop, duration: 0 })
    })
  },
  openThread(e) { this.setData({unreadOnly:false}); this.showThreads(this.data.threads, e.currentTarget.dataset.key) },
  closeThread() { this.showThreads(this.data.threads, null) },
  editNick() { this.setData({ renaming: !this.data.renaming, nickError: '' }) },
  async saveNick(e) {
    if (this.data.savingNick) return
    const nick = (e.detail.value.nick || '').trim()
    if (!nick || Array.from(nick).length > 16) {
      return this.setData({ nickError: '请输入 1 至 16 个字符的昵称' })
    }
    if (nick === this.data.me.nick) return this.editNick()
    this.setData({ savingNick: true, nickError: '' })
    try {
      const result = await request('user/nickname', { nick }, true)
      if (this.closed) return
      this.setData({ me: profile(result), renaming: false })
      toast('昵称已更新')
    } catch (err) {
      this.setData({ nickError: err.message || '昵称保存失败' })
    } finally {
      if (!this.closed) this.setData({ savingNick: false })
    }
  },
  editQuery(e) { this.setData({ q: e.detail.value }) },
  search() {
    this.setData({ category: '',submitted:this.data.q.trim(),order:'all' })
    return this.load(this.data.tab)
  },
  filter(e) {
    this.setData({ category: e.currentTarget.dataset.cat || '', q: '',submitted:'' })
    return this.load(this.data.tab)
  },
  sortBy(e) {
    const target=e.currentTarget.dataset.order
    const order=target==='price' ? (this.data.order==='low'?'high':'low') : target
    this.setData({order,rows:sortItems(this.original||[],order)})
  },
  editItem(){
    const draft=this.data.selected
    if(!draft||draft.seller!==this.data.id)return
    this.setData({draft,draftCategory:Math.max(0,this.data.cats.indexOf(draft.category))})
    return this.load('发布')
  },
  async verify(e){
    if(this.data.verifying)return
    const {name,no}=e.detail.value
    if(!name.trim()||!no.trim())return toast('请填写模拟姓名和测试学号')
    this.setData({verifying:true})
    try{
      await request('user/verify',{name:name.trim(),no:no.trim()},true)
      this.setData({sent:true})
      toast('已提交认证，请等待审核')
    }catch(err){error(err)}
    finally{this.setData({verifying:false})}
  },
  broken(e) {
    const key = e.currentTarget.dataset.key
    if (key === 'selected') this.setData({ 'selected.cover': '' })
    else if (this.data.rows[key]) this.setData({ ['rows[' + key + '].cover']: '' })
  },
  async view(e) {
    const item = this.data.rows[e.currentTarget.dataset.index]
    if (!item || this.data.busy) return
    const version = this.version
    try {
      const detail = item.state === 'LIVE' ? await request('goods/detail', { id: item.id }) : item
      if (version === this.version) this.setData({ selected: card(detail) })
    } catch (err) { error(err) }
  },
  stopScroll() {},
  dismiss() { if (!this.data.busy) this.setData({ selected: null }) },
  async mark(e) {
    const type = e.currentTarget.dataset.type
    const item=this.data.rows[e.currentTarget.dataset.index] || this.data.selected
    if (!item || this.marking || this.data.busy) return
    if (!this.data.id) {
      return this.requireLogin(type==='cart'?'登录后即可加入购物车':'登录后即可收藏商品',{type,item})
    }
    const add=type==='cart' ? this.data.tab!=='购物车' : !this.data.saved[item.id]
    return this.updateMark(item,type,add)
  },
  async updateMark(item,type,add) {
    this.marking=true
    try {
      await request('goods/mark',{id:item.id,type,add},true)
      if(type==='fav')this.setData({saved:Object.assign({},this.data.saved,{[item.id]:add})})
      if(!add && (type==='cart'||this.data.tab==='收藏'))await this.load(this.data.tab)
      toast(add ? (type === 'cart' ? '已加入购物车' : '已收藏') : '已移除')
    } catch (err) { error(err) } finally { this.marking=false }
  },
  async save(e) {
    if (this.data.sending) return
    const form = e.detail.value
    const data = {
      title: form.title.trim(), detail: form.detail.trim(), photo: form.photo.trim(),
      price: form.price.trim(), category: this.data.cats[this.data.draftCategory], id: this.data.draft.id || 0
    }
    if (!data.title || !data.detail || !data.category) return toast('请填写标题、分类和说明')
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(data.price) || Number(data.price) <= 0) return toast('请填写正确的价格')
    if (data.photo && !data.photo.startsWith('https://')) return toast('请使用 HTTPS 图片地址')
    this.setData({ sending: true })
    try {
      await request('goods/save', data, true)
      this.previous='我的'
      this.setData({draft:{}})
      await this.load('我发布的')
      toast('已提交商品审核')
    } catch (err) { error(err) }
    finally { this.setData({ sending: false }) }
  },
  selectCategory(e) { this.setData({ draftCategory: Number(e.detail.value) }) },
  talk(e) {
    if (this.data.busy) return
    const x = e.currentTarget.dataset.message || this.data.selected
    if (!this.data.id) return this.requireLogin('登录后即可与卖家议价',{type:'talk',item:x})
    const to = x.seller || (x.sender === this.data.id ? x.recipient : x.sender)
    wx.showModal({
      title: '议价私信', editable: true, placeholderText: '写下想对对方说的话',
      confirmText: '发送', confirmColor: '#09694e',
      success: async r => {
        if (!r.confirm || !r.content || !r.content.trim()) return
        try {
          await request('user/send', { item: x.item || x.id, to, body: r.content.trim() }, true)
          await this.load('消息', 'user-' + to)
        } catch (err) { error(err) }
      }
    })
  },
  async buy() {
    if (this.data.busy) return
    const x = this.data.selected
    if (!x || x.state !== 'LIVE' || x.seller === this.data.id) return
    if (!this.data.id) return this.requireLogin('登录后请在商品详情中确认抢购',{type:'buy',item:x})
    this.setData({ busy: true })
    try {
      const rid = 'wx-' + Date.now() + '-' + Math.random().toString(36).slice(2)
      let r = await request('trade/buy', { item: x.id, ver: x.ver, rid }, true)
      for (let j = 0; j < 10 && r.state === 'PENDING'; j++) {
        await sleep(800)
        r = await request('trade/result', { rid })
      }
      if (['CREATED', 'REJECTED'].includes(r.state)) this.setData({ unread: true })
      if (r.state === 'CREATED' || r.state === 'PENDING') {
        this.setData({status:''})
        this.previous = this.data.active
        await this.load('订单')
      }
      toast(({ PENDING: '处理中，请稍后刷新订单', CREATED: '已生成订单', BUSY: '商品已被预订', REJECTED: '库存或价格有变' })[r.state] || '请查看订单')
    } catch (err) { error(err) }
    finally { this.setData({ busy: false }) }
  },
  async step(e) {
    const { rid, action } = e.currentTarget.dataset
    try {
      await request('trade/step', { rid, action }, true)
      this.setData({ unread: true })
      await this.load('订单')
    } catch (err) { error(err) }
  }
})
