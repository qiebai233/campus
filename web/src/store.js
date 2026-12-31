import { ref, shallowRef } from 'vue'
import { createApi } from './api.js'

let token = ''
export const api = createApi(() => token, logout)
export const me = shallowRef({})
export const message = ref('')
export const inboxVersion = ref(0)
export const unread = ref(false)
export const categories = ['出行', '教材', '数码', '生活']

export async function login(id, code) {
  const session = await api.post('user/login', { id, code })
  if (!session?.token || Number(session.id) !== id) throw new Error('登录失败，请稍后重试')
  token = session.token
  try {
    const account = await api.get('user/me')
    if (Number(account?.id) !== id) throw new Error('账号信息未能确认，请重新登录')
    me.value = account
  } catch (error) {
    token = ''
    throw error
  }
  connect()
}

let socket, retry
async function connect() {
  if (!token) return
  try {
    const ticket = await api.post('user/ticket')
    if (!token) return
    const scheme = location.protocol === 'https:' ? 'wss://' : 'ws://'
    socket = new WebSocket(scheme + location.host + '/ws?t=' + encodeURIComponent(ticket))
    socket.onmessage = () => {
      unread.value = true
      inboxVersion.value++
    }
    socket.onclose = reconnect
  } catch {
    reconnect()
  }
}
function reconnect() {
  if (token) retry = setTimeout(connect, 3000)
}
export function logout() {
  token = ''
  clearTimeout(retry)
  socket?.close()
  location.reload()
}

export async function report(item, kind) {
  const reason = prompt('请说明事实与依据')?.trim()
  if (!reason) return
  await api.post('user/report', { item, kind, reason })
  message.value = '已提交，请等待管理员处理'
}

export async function send(item, to) {
  const body = prompt('向用户 ' + to + ' 发送议价私信')?.trim()
  if (!body) return false
  await api.post('user/send', { item, to, body })
  inboxVersion.value++
  return true
}
