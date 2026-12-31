'use strict'
const { spawnSync } = require('node:child_process')
const { randomInt } = require('node:crypto')
const { createInterface } = require('node:readline/promises')
const { join } = require('node:path')

function issue(id, docker, exec = spawnSync) {
  if (!/^[1-4]$/.test(id)) throw Error('请输入 1 到 4 之间的演示账号。')
  const pin = String(randomInt(100000, 1000000))
  // Use stdin so the verification code never appears in the command line.
  const result = exec(docker, ['compose', '-f', 'compose.yaml', 'exec', '-T', 'redis',
    'redis-cli', '-x', 'SETEX', 'demo:reset:' + id, '300'],
    { input: pin + ':5', encoding: 'utf8', timeout: 15000, cwd: __dirname })
  if (result.status !== 0 || result.stdout.trim() !== 'OK') {
    throw Error('验证码生成失败。请先启动 Docker Desktop 并运行 full.cmd。')
  }
  return pin
}

async function main() {
  const cli = createInterface({ input: process.stdin, output: process.stdout })
  let id
  try {
    id = (await cli.question('林间集 · 请输入需要重置密码的演示账号（1 至 4）：')).trim()
  } finally { cli.close() }
  const docker = ['docker.exe', join(process.env.ProgramFiles || 'C:/Program Files','Docker/Docker/resources/bin/docker.exe'),
    join(process.env.LOCALAPPDATA || '', 'Programs/DockerDesktop/resources/bin/docker.exe')]
    .find(d => spawnSync(d, ['--version'], { timeout: 5000 }).status === 0)
  if (!docker || process.env.DOCKER_HOST) throw Error('请使用本机 Docker Desktop。')
  const context = spawnSync(docker, ['context','inspect','--format','{{.Endpoints.docker.Host}}'], {encoding:'utf8',timeout:5000})
  if (context.status !== 0 || !context.stdout.trim().startsWith('npipe://')) throw Error('请切换到本机 Docker Desktop。')
  const pin = issue(id, docker)
  console.log('账号 ' + id + ' 的一次性验证码为 ' + pin)
  console.log('5 分钟有效，重新生成后旧码失效。仅在自己的小程序中输入，用完请关闭窗口。')
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1 })
module.exports = { issue }
