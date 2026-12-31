import test from 'node:test'
import assert from 'node:assert/strict'
import { createApi, reserve } from '../src/api.js'

test('搜索使用 UTF-8 查询参数，表单带登录令牌，空响应可用', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init })
    return init.method === 'GET' ? Response.json([{ id: 1 }]) : new Response(null, { status: 204 })
  })
  const api = createApi(() => 'test-token')
  assert.deepEqual(await api.get('search/find', { q: '自行车 & 锁' }), [{ id: 1 }])
  assert.equal(new URL(calls[0].url, 'http://localhost').searchParams.get('q'), '自行车 & 锁')
  await api.post('goods/mark', { id: 1, type: 'fav', add: false })
  assert.equal(calls[1].init.headers.Authorization, 'test-token')
  assert.equal(calls[1].init.body.get('add'), 'false')
})

test('服务错误保留后端说明', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({message:'商品不可用'}, { status:400 }))
  await assert.rejects(createApi(() => '').get('goods/detail', { id: 1 }), /商品不可用/)
})

for (const [first, next, polls] of [['PENDING','CREATED',1], ['PENDING','PENDING',12], ['BUSY','BUSY',0], ['PENDING','REJECTED',1]]) {
  test('抢购 ' + first + ' → ' + next + ' 仅提交一次', async () => {
    let posted = 0, reads = 0, requestId
    const api = {
      async post(path, data) {
        assert.equal(path, 'trade/buy')
        assert.equal(data.item, 1)
        assert.equal(data.ver, 3)
        requestId = data.rid
        posted++
        return { state: first }
      },
      async get(path, data) {
        assert.equal(path, 'trade/result')
        assert.equal(data.rid, requestId)
        reads++
        return { state: next }
      }
    }
    const result = await reserve(api, {id:1, ver:3}, () => {}, async () => {})
    assert.equal(result.state, next)
    assert.equal(result.rid, requestId)
    assert.equal(posted, 1)
    assert.equal(reads, polls)
  })
}
