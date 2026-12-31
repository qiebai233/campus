export function createApi(getToken, onExpired = () => {}) {
  async function request(path, data, method) {
    const params = new URLSearchParams(data)
    const query = method === 'GET' && params.size ? '?' + params : ''
    const token = getToken()
    let response
    try {
      response = await fetch('/api/' + path + query, {
        method,
        headers: token ? { Authorization: token } : {},
        body: method === 'POST' ? params : undefined
      })
    } catch {
      throw new Error('无法连接后端，请检查 Docker 和网关服务')
    }
    let result = await response.text()
    try { result = JSON.parse(result) } catch { /* 字符串票据或空响应 */ }
    if (!response.ok) {
      if (response.status === 401 && token && token === getToken()) onExpired()
      if (path === 'user/login' && response.status === 409) throw new Error('账号或密码不正确，请重新输入')
      if (path === 'user/reset-password' && response.status === 404) throw new Error('请运行 full.cmd 更新用户服务')
      throw new Error(result?.message || '请求未成功，状态码 ' + response.status)
    }
    return result
  }

  return {
    get: (path, data) => request(path, data, 'GET'),
    post: (path, data) => request(path, data, 'POST')
  }
}

// 每次抢购只生成一次请求号。轮询期间不重复提交订单。
export async function reserve(api, item, pending, wait = () => new Promise(r => setTimeout(r, 700))) {
  const rid = crypto.randomUUID()
  let result = await api.post('trade/buy', { item: item.id, ver: item.ver, rid })
  for (let i = 0; i < 12 && result.state === 'PENDING'; i++) {
    pending()
    await wait()
    result = await api.get('trade/result', { rid })
  }
  return { state: result.state, rid }
}
