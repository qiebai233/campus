import test from 'node:test'
import assert from 'node:assert/strict'
import { createApi } from '../src/api.js'

test('网页与小程序共用登录和验证码重置接口', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (path, init) => {
    calls.push([path, Object.fromEntries(init.body), init.headers])
    return new Response(null, {status:204})
  })
  const api = createApi(() => '')
  await api.post('user/login', {id:3, code:'sample'})
  await api.post('user/reset-password', {id:3, pin:'000001', password:'example'})
  assert.deepEqual(calls, [
    ['/api/user/login', {id:'3', code:'sample'}, {}],
    ['/api/user/reset-password', {id:'3', pin:'000001', password:'example'}, {}]
  ])
})

test('仅已登录且会话过期时触发退出', async t => {
  let token = ''
  let count = 0
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {status:token ? 401 : 409}))
  const api = createApi(() => token, () => { count++ })
  await assert.rejects(api.post('user/login', {}), /账号或密码不正确/)
  assert.equal(count,0)
  token = 'test-only'
  await assert.rejects(api.get('user/me'), /401/)
  assert.equal(count,1)
})
