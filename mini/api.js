const base = 'http://127.0.0.1:8080'

const guestReads = new Set(['recommend/feed', 'goods/list', 'goods/detail', 'search/find'])

function logout() {
  getApp().session = null
  wx.reLaunch({ url: '/pages/market/index' })
}

function request(path, data = {}, post = false) {
  const session = getApp().session
  const login = path === 'user/login'
  const publicRequest = login || path === 'user/reset-password'
  if (!publicRequest && !session && (post || !guestReads.has(path))) return Promise.reject(new Error('请先登录'))
  return new Promise((resolve, reject) => {
    const header = { 'content-type': 'application/x-www-form-urlencoded' }
    if (session && !publicRequest) header.Authorization = session.token
    wx.request({
      url: base + '/' + path, data, header,
      method: post ? 'POST' : 'GET',
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(res.data)
        if (res.statusCode === 401 && session && !publicRequest && session === getApp().session) {
          logout()
          return reject(new Error('登录已过期，请重新登录'))
        }
        if ((path === 'user/reset-password' || path === 'user/nickname') && res.statusCode === 404) {
          return reject(new Error('请先在电脑上运行 full.cmd 更新用户服务'))
        }
        const msg = login && res.statusCode === 409 ? '账号或密码不正确，请重新输入'
          : (res.data && res.data.message) || '请求失败，请稍后重试'
        reject(new Error(msg))
      },
      fail() { reject(new Error('无法连接服务，请检查后端是否启动')) }
    })
  })
}

module.exports = { request, logout, base }
