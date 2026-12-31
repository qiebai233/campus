const { request } = require('../../api')

Page({
  data: { showForm: false, visible: false, busy: false, error: '' },
  onLoad(options) {
    this.setData({ reason: options.reason ? decodeURIComponent(options.reason) : '' })
  },
  onUnload() { this.closed = true },
  returnToMarket() {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
    if (pages.length > 1 && pages[pages.length - 2].route === 'pages/market/index') {
      return wx.navigateBack({ delta: 1, fail: () => this.openHome() })
    }
    this.openHome()
  },
  openHome() {
    wx.reLaunch({
      url: '/pages/market/index',
      fail: () => {
        getApp().session = null
        this.setData({ showForm: true, busy: false, error: '首页未打开，请重新登录' })
      }
    })
  },
  onShow() {
    if (getApp().session) {
      this.setData({ showForm: false })
      this.returnToMarket()
      return
    }
    this.setData({ showForm: true })
  },
  forgot() {
    if (!this.data.busy) wx.navigateTo({ url: '/pages/recover/index' })
  },
  toggle() { this.setData({ visible: !this.data.visible }) },
  help() {
    wx.showModal({
      title: '演示账号',
      content: '初始账号与密码：\n买家 3 / [本地设置]\n卖家 2 / [本地设置]\n新同学 4 / [本地设置]\n改过密码后请用新密码。仅用于本机演示，请勿使用微信密码。',
      showCancel: false
    })
  },
  async login(event) {
    if (this.data.busy) return
    const form = event && event.detail && event.detail.value || {}
    const account = String(form.id || '').trim()
    const code = String(form.code || '').trim()
    if (!/^[1-9][0-9]*$/.test(account) || !Number.isSafeInteger(Number(account))) {
      return this.setData({ error: '请输入有效的数字账号' })
    }
    if (!code) return this.setData({ error: '请输入密码' })
    this.setData({ busy: true, error: '', visible: false })
    try {
      const result = await request('user/login', { id: Number(account), code }, true)
      if (this.closed) return
      if (!result || !result.token || Number(result.id) !== Number(account)) {
        throw new Error('登录失败，请稍后重试')
      }
      getApp().session = { id: Number(account), token: result.token }
      this.returnToMarket()
    } catch (err) {
      if (this.closed) return
      this.setData({ busy: false, error: err.message })
    }
  }
})
