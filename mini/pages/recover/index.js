const { request } = require('../../api')

Page({
  data: { busy: false, error: '', done: false, visible: false },
  onLoad() {
    if (getApp().session) wx.reLaunch({ url: '/pages/market/index' })
  },
  toggle() { this.setData({ visible: !this.data.visible }) },
  instructions() {
    wx.showModal({
      title: '在电脑上获取验证码',
      content: '在运行项目的电脑上打开 campus 文件夹，双击 ResetCode.cmd，输入同一个演示账号并回车。将窗口中的 6 位数字填到这里。新验证码会替换旧码。',
      showCancel: false, confirmText: '知道了', confirmColor: '#09694e'
    })
  },
  back() {
    const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
    if (pages.length > 1 && pages[pages.length - 2].route === 'pages/login/index') {
      return wx.navigateBack({ delta: 1 })
    }
    wx.reLaunch({ url: '/pages/login/index' })
  },
  async reset(e) {
    if (this.data.busy || this.data.done) return
    const fields = e.detail.value || {}
    const id = String(fields.id || '').trim()
    const pin = String(fields.pin || '').trim()
    const password = fields.password || ''
    let error = ''
    if (!/^[1-4]$/.test(id)) error = '请输入演示账号 1、2、3 或 4'
    else if (!/^[0-9]{6}$/.test(pin)) error = '请输入电脑上显示的 6 位验证码'
    else if (password.length < 3 || password.length > 64 || password !== password.trim()) {
      error = '密码需为 3 至 64 位，首尾不能包含空格'
    } else if (password !== fields.confirm) error = '两次输入的密码不一致'
    if (error) return this.setData({ error })
    this.setData({ busy: true, error: '', visible: false })
    try {
      await request('user/reset-password', { id: Number(id), pin, password }, true)
      this.setData({ done: true })
    } catch (err) {
      this.setData({ error: err.message || '重置失败，请重试' })
    } finally {
      this.setData({ busy: false })
    }
  }
})
