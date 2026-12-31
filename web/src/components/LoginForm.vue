<script setup>
import { ref, onMounted } from 'vue'
import { api, login } from '../store.js'

import Icon from './Icon.vue'

defineProps({reason:String})
const emit = defineEmits(['success','close'])
const panel = ref(null)
onMounted(()=>panel.value.showModal())
const invited = import.meta.env.MODE === 'invited'
const account = ref('')
const password = ref('')
const pin = ref('')
const repeat = ref('')
const busy = ref(false)
const resetting = ref(false)
const visible = ref(false)
const error = ref('')
const notice = ref('')

function switchMode(reset) {
  resetting.value = reset
  visible.value = false
  password.value = repeat.value = pin.value = ''
  notice.value = error.value = ''
}

async function submit() {
  if (busy.value) return
  notice.value = error.value = ''
  const id = Number(account.value)
  if (!/^[1-9][0-9]*$/.test(account.value) || !Number.isSafeInteger(id)) {
    error.value = '请输入有效的数字账号'
    return
  }
  const code = password.value.trim()
  if (resetting.value) {
    if (id > 4) error.value = '仅支持演示账号 1 至 4'
    else if (!/^[0-9]{6}$/.test(pin.value)) error.value = '请输入电脑上显示的 6 位验证码'
    else if (code.length < 3 || code.length > 64 || password.value !== code) {
      error.value = '密码需为 3 至 64 位，首尾不能包含空格'
    } else if (code !== repeat.value) error.value = '两次输入的密码不一致'
  } else if (!code) error.value = '请输入密码'
  if (error.value) return

  busy.value = true
  visible.value = false
  try {
    if (resetting.value) {
      await api.post('user/reset-password', { id, pin: pin.value, password: code })
      switchMode(false)
      notice.value = '密码已更新，请用新密码登录。小程序也使用这个密码。'
    } else {
      await login(id, code)
      emit('success')
    }
  } catch (err) {
    error.value = err.message || '请求未成功，请稍后重试'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <dialog class="entry" ref="panel" aria-labelledby="login-title" @cancel.prevent="!busy && emit('close')"
    @click.self="!busy && emit('close')">
    <div class="entry-card">
      <section class="brand" :class="{resetting}">
        <h1><img src="/sprout.svg" alt="">林间集</h1>
        <p>让闲置，遇见新同学</p>
      </section>
      <section class="access">
        <button class="dismiss" :disabled="busy" aria-label="关闭登录" @click="emit('close')"><Icon name="close"/></button>
        <h2 id="login-title">{{ resetting ? '重设密码' : '欢迎回来' }}</h2>
        <p v-if="resetting">在项目文件夹双击 <b>ResetCode.cmd</b>，输入同一账号，获取 5 分钟内有效的一次性验证码。</p>
        <p v-else-if="invited">远程体验 · 请使用邀请人提供的账号和临时密码。仅填写模拟数据，操作会保存到演示系统。</p>
        <p v-else>{{reason || '登录林间集，和同学交换校园好物'}}</p>
        <form :key="resetting ? 'reset' : 'login'" @submit.prevent="submit">
          <label for="account">账号</label>
          <input id="account" v-model.trim="account" name="username" autocomplete="username" maxlength="16"
            autofocus inputmode="numeric" placeholder="请输入数字账号" :disabled="busy" required>
          <template v-if="resetting">
            <label for="pin">验证码</label>
            <input id="pin" v-model.trim="pin" autocomplete="one-time-code" inputmode="numeric"
              maxlength="6" placeholder="请输入 6 位验证码" :disabled="busy" required>
          </template>
          <label for="password">{{ resetting ? '新密码' : '密码' }}</label>
          <div class="password">
            <input id="password" v-model="password" name="password" :type="visible ? 'text' : 'password'"
              :autocomplete="resetting ? 'new-password' : 'current-password'" :maxlength="resetting ? 64 : 128"
              :placeholder="resetting ? '请输入 3 至 64 位新密码' : '请输入密码'" :disabled="busy" required>
            <button type="button" class="link" :disabled="busy" @click="visible = !visible"
              :aria-label="visible ? '隐藏密码' : '显示密码'">{{ visible ? '隐藏' : '显示' }}</button>
          </div>
          <template v-if="resetting">
            <label for="repeat">确认新密码</label>
            <input id="repeat" v-model="repeat" :type="visible ? 'text' : 'password'" maxlength="64"
              autocomplete="new-password" placeholder="请再次输入新密码" :disabled="busy" required>
          </template>
          <p v-if="error" role="alert">{{ error }}</p>
          <p v-if="notice" role="status">{{ notice }}</p>
          <t-button block size="large" type="submit" :loading="busy">
            {{ busy ? '请稍候…' : resetting ? '验证并重置密码' : '登录' }}
          </t-button>
        </form>
        <div v-if="!invited" class="links">
          <details v-if="!resetting">
            <summary>演示账号说明</summary>
            <div>买家 3 / [本地设置]　卖家 2 / [本地设置]<br>新同学 4 / [本地设置]<br>以上为初始密码，重置后请用新密码。</div>
          </details>
          <button type="button" class="link" :disabled="busy" @click="switchMode(!resetting)">
            {{ resetting ? '返回登录' : '忘记密码？' }}
          </button>
        </div>
      </section>
    </div>
  </dialog>
</template>


<style scoped>
.entry{padding:0;max-width:890px;border:none;border-radius:24px;max-height:94dvh}
.entry-card{display:grid;grid-template-columns:1fr 1.05fr}
.brand{background:#c4f4e7 url(/campus-ride.webp) 1% bottom / cover no-repeat;text-align:center;padding:13% 0 0 5%;min-height:468px}
.brand.resetting{background-position:15% bottom;padding-top:19%}
.brand h1{display:flex;align-items:center;justify-content:center;color:var(--forest);font-size:38px;gap:9px;font-weight:900;letter-spacing:2px;margin:0}
.brand img{width:46px}
.brand p{color:var(--forest);margin-top:2px;font-size:17px;font-weight:600;letter-spacing:.08em}
.access{min-width:0;padding:48px 11%;position:relative}
h2{font-size:29px;margin:0}
.access>p{color:var(--muted);margin:8px 0 26px;font-size:14px}
label{display:block;font-weight:600;margin:16px 0 7px;font-size:14px}
input{width:100%;padding:11px 14px}
.password{position:relative}
.password input{padding-right:60px}
.password button{position:absolute;top:0;bottom:0;right:14px}
.t-button{margin:26px 0 16px;height:46px;border-radius:12px;font-weight:600}
.links{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap}
.link,summary{padding:0;border:none;background:none;cursor:pointer;font-size:14px;line-height:24px;color:var(--brand)}
summary{color:var(--muted)}
details div{padding-top:8px;font-size:13px}
p[role]{margin:12px 0 0;color:var(--brand);font-size:14px}
p[role=alert]{color:var(--danger)}
@media(max-width:760px){
 .entry{max-width:430px}
 .entry-card{display:block}
 .brand{height:clamp(112px,22dvh,202px);min-height:0;padding:6% 7% 0;display:flex;align-items:flex-start;justify-content:flex-start;flex-direction:column;background-position:50% 35%;background-size:cover;transform:scaleX(-1)}
 .brand:before{content:"";position:absolute;inset:0;background:linear-gradient(230deg,#ccf6ea 10%,#ccf6ea99 32%,transparent 58%)}
 .brand h1,.brand p{transform:scaleX(-1);align-self:flex-end}
 .brand h1{font-size:24px;gap:6px;letter-spacing:0}
 .brand img{width:32px}
 .brand p{font-size:13px;letter-spacing:0;margin:4px 0}
 .brand.resetting{display:none}
 .access{padding:26px 7%}
 .access>p{margin:4px 0 18px}
 .access input{font-size:16px}
 .access h2{font-size:24px}
 .t-button{margin:21px 0 12px}
 .entry{overflow:auto}
 .access .dismiss{top:18px;right:16px}
}
</style>
