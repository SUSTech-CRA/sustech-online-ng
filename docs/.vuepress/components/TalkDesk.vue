<script setup>
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({ admin: Boolean })
const api = import.meta.env.VITE_TALK_API || 'https://api.sustech.online/talks'
const labels = { pending:'待审核', withdrawn:'已撤回', processing:'处理中', publishing:'待发布', published:'已发布', rejected:'已驳回', failed:'处理失败', checks_failed:'发布检查失败', removed:'已下架' }
const mode = ref(props.admin ? 'pending' : 'submit')
const busy = ref(false), error = ref(''), message = ref('')
const file = ref(), note = ref(''), code = ref(''), result = ref()
const contactMethods = [
  { label: 'QQ', placeholder: '请输入 QQ 号', type: 'text', inputmode: 'numeric', pattern: '[0-9]+' },
  { label: '微信', placeholder: '请输入微信号', type: 'text', inputmode: 'text' },
  { label: '手机', placeholder: '请输入手机号', type: 'tel', inputmode: 'tel' },
  { label: '邮箱', placeholder: '请输入邮箱地址', type: 'email', inputmode: 'email' },
]
const method = ref(contactMethods[0])
const contacts = ref({})
const contact = computed(() => {
  const label = method.value.label
  const value = contacts.value[label]?.trim()
  return value ? label + '：' + value : ''
})
function resetContact() {
  method.value = contactMethods[0]
  contacts.value = {}
}
const showPassword = ref(false), confirming = ref(false)
const signed = ref(false), name = ref(''), password = ref(''), rows = ref([])
const offset = ref(0), search = ref(''), active = ref(), reason = ref('')

const replacement = ref(), localPoster = ref(''), broken = ref(false), deleting = ref(false)
const publishedPoster = computed(() => {
  const talk = active.value
  if (!talk?.filename?.endsWith('.md') || localPoster.value || talk.poster !== talk.originalPoster ||
      !talk.poster?.startsWith('https://gtimg.liziwl.cn/post-img/')) return ''
  const slug = encodeURIComponent(talk.filename.slice(0, -3))
  return 'https://sustech.online/study/talks/' + slug + '.html#海报链接'
})
function clearPoster() {
  if (localPoster.value) URL.revokeObjectURL(localPoster.value)
  localPoster.value = ''
  replacement.value = null
  broken.value = deleting.value = false
}
watch(active, clearPoster)
onUnmounted(clearPoster)
function choosePoster(event) {
  clearPoster()
  const next = event.target.files[0]
  event.target.value = ''
  if (!next) return
  if (next.size > 10485760) { error.value = '海报不能超过 10 MB'; return }
  message.value = error.value = ''
  replacement.value = next
  localPoster.value = URL.createObjectURL(next)
}
async function uploadPoster(regenerate) {
  const { filename, revision } = active.value
  const params = new URLSearchParams({ filename, revision, regenerate })
  const draft = await request('/poster?' + params, replacement.value)
  Object.assign(active.value, draft)
  clearPoster()
  message.value = regenerate ? '已生成草稿，请核对时间、地点和简介后保存。' : '海报已上传，保存后生效。'
}
async function removeTalk() {
  const {filename,revision} = active.value
  await request('/delete', {filename,revision})
  message.value = '删除请求已加入发布队列，合并后生效。'
  await load('library',offset.value)
}

async function request(path, body) {
  const upload = body instanceof File
  const headers = { 'X-Talk': '1' }
  if (upload && !props.admin) {
    if (mode.value === 'resubmit') headers['X-Ticket'] = code.value
    headers['X-Note'] = encodeURIComponent(note.value)
    headers['X-Contact'] = encodeURIComponent(contact.value)
  } else if (body && !upload) headers['Content-Type'] = 'application/json'
  const resp = await fetch(api + path, {
    method: body ? 'POST' : 'GET', headers, cache: 'no-store',
    credentials: props.admin ? 'include' : 'omit',
    body: upload ? body : JSON.stringify(body)
  })
  if (resp.status === 401) {
    signed.value = false
    rows.value = []
    active.value = null
  }
  if (!resp.ok) {
    const detail = (await resp.json().catch(() => ({}))).detail
    throw new Error(typeof detail === 'string' ? detail : '请求失败，请检查输入或稍后重试')
  }
  return resp.json()
}

async function run(fn) {
  if (busy.value) return
  busy.value = true
  message.value = error.value = ''
  try { await fn() }
  catch (e) { error.value = e instanceof TypeError ? '无法连接服务，请稍后重试' : e.message }
  finally { busy.value = false }
}

function select(tab) {
  confirming.value = false
  note.value = ''
  resetContact()
  mode.value = tab
  error.value = message.value = ''
  result.value = null
  file.value = null
}
async function submit() {
  const replacing = mode.value === 'resubmit'
  if ((!file.value && (!replacing || !result.value.reusable)) || file.value?.size > 10485760) throw new Error('请上传不超过 10 MB 的图片')
  const data = await request('/submit', file.value || new File([], 'keep.jpg'))
  code.value = data.id
  select('query')
  if (location.search) history.replaceState(null, '', location.pathname)
  message.value = replacing ? '重新投稿成功，旧编号已失效。请保存下方新编号。' : '投稿成功，请保存编号。凭此编号可以查询和撤回投稿，请勿分享。'
}
async function withdraw() {
  await request('/withdraw', { id: code.value })
  await query()
  message.value = '已撤回，管理员不会再审核这份投稿。'
}
function revise() {
  file.value = null
  note.value = result.value.note || ''
  resetContact()
  message.value = error.value = ''
  mode.value = 'resubmit'
}
function submitQuery() {
  // 小程序没有地址栏。仅响应手动提交，链接里的 id 仍按投稿编号校验。
  if (code.value.trim() === '管理') {
    window.location.assign('/admin/talks.html')
    return
  }
  run(query)
}
async function query() {
  confirming.value = false
  result.value = null
  code.value = code.value.trim().toUpperCase()
  if (!/^TK-[A-F0-9]{32}$/.test(code.value)) throw new Error('请填写完整的投稿编号')
  result.value = await request('/query', { id: code.value })
}
async function load(tab = mode.value, start = 0) {
  active.value = null
  rows.value = []
  mode.value = tab
  offset.value = start
  const path = tab === 'library' ? '/library?q=' + encodeURIComponent(search.value) : '/reviews?status=' + tab
  rows.value = await request(path + '&offset=' + start)
  signed.value = true
}
async function login() {
  try {
    await request('/login', { name: name.value, password: password.value })
    await load()
  } finally { password.value = ''; showPassword.value = false }
}
async function logout() {
  await request('/logout', {})
  signed.value = false
  rows.value = []
  active.value = null
}
async function save(action) {
  if (action === 'edit') {
    if (replacement.value || deleting.value) throw new Error('请先处理海报或取消删除')
    await request('/edit', active.value)
  }
  else await request('/review', { id: active.value.id, action, reason: reason.value })
  message.value = action === 'edit' ? '修改已保存，已加入发布队列。' : '审核结果已提交。'
  await load(mode.value, offset.value)
}
onMounted(() => {
  if (props.admin) run(async () => {
    try { await load() }
    catch (e) { if (e.message !== '请先登录') throw e }
  })
  else {
    const id = new URLSearchParams(location.search).get('id')
    if (id) { select('query'); code.value = id; run(query) }
  }
})
</script>

<template>
  <section class="desk" :aria-busy="busy">
    <div v-if="!admin" class="bar">
      <button :disabled="busy" v-for="(label, key) in {submit:'海报投稿',query:'进度查询'}" :key="key"
        :class="{primary:mode===key}" @click="select(key)">{{ label }}</button>
    </div>
    <div v-else-if="signed" class="bar">
      <button v-for="(label,key) in {...labels,library:'讲座管理'}" :key="key"
        :class="{primary:mode===key}" @click="run(()=>load(key))">{{ label }}</button>
      <button @click="run(logout)">退出</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="message || busy" role="status">{{ busy ? '正在处理…' : message }}</p>

    <form v-if="mode==='submit' || mode==='resubmit'" @submit.prevent="run(submit)">
      <strong v-if="mode==='resubmit'">编辑投稿 · {{ code }}</strong>
      <p v-if="mode==='resubmit'">重新提交后会生成新编号，旧编号立即失效。{{ result.reusable?'原海报保留 7 天，不选文件将沿用原图。':'请重新上传海报。' }}联系方式留空则保留原值。</p>
      <p>投稿无需登录。请上传可公开发布的学术讲座海报，确保主题、主讲人、时间和地点清晰可读。系统会先用大模型识别海报、生成文案，审核通过后再发布。</p>
      <label>海报 · JPG、PNG 或 WebP，最多 10 MB、2000 万像素
        <input type="file" :required="mode==='submit' || !result.reusable" accept="image/jpeg,image/png,image/webp" @change="file=$event.target.files[0]">
      </label>
      <label>补充说明（选填）
        <textarea v-model="note" rows="3" maxlength="400" aria-describedby="note-hint"/>
        <small id="note-hint">海报和说明会发送到私有 GitHub 仓库供审核。联系方式请填在下方。</small>
      </label>
      <fieldset class="contact">
        <legend>联系方式（选填，仅管理员可见）</legend>
        <div class="contact-row">
          <select v-model="method" aria-label="联系方式类型">
            <option v-for="item in contactMethods" :key="item.label" :value="item">{{ item.label }}</option>
          </select>
          <input :key="method.label" v-model="contacts[method.label]"
            :type="method.type" :inputmode="method.inputmode" :pattern="method.pattern"
            :aria-label="method.label + '（选填）'" :placeholder="method.placeholder"
            :maxlength="100 - method.label.length - 1" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
      </fieldset>
      <div class="bar">
        <button class="primary" :disabled="busy">{{ mode==='resubmit' ? '重新投稿并获取新编号' : '提交审核' }}</button>
        <button v-if="mode==='resubmit'" type="button" @click="select('query');run(query)">取消编辑</button>
      </div>
    </form>
    <form v-else-if="mode==='query'" @submit.prevent="submitQuery">
      <label>投稿编号<input v-model="code" placeholder="TK-…" required @input="result=null;confirming=false" :disabled="busy"></label>
      <div class="bar">
        <button class="primary">查询进度</button>
        <button v-if="code" type="button" @click="run(async()=>{await navigator.clipboard.writeText(code);message='编号已复制'})">复制编号</button>
      </div>
      <article v-if="result">
        <strong>{{ labels[result.status] }}</strong>
        <p>投稿时间 {{ new Date(result.created).toLocaleString() }}</p>
        <p v-if="result.reason">审核意见 · {{ result.reason }}</p>
        <div v-if="result.status==='pending'">
          <button v-if="!confirming" type="button" @click="confirming=true">撤回投稿</button>
          <template v-else>
            <p>确认撤回这份投稿？撤回后可编辑并重新投稿。</p>
            <div class="bar">
              <button type="button" @click="run(withdraw)">确认撤回</button>
              <button type="button" @click="confirming=false">保留投稿</button>
            </div>
          </template>
        </div>
        <button v-if="['withdrawn','rejected'].includes(result.status)" type="button" class="primary" @click="revise">编辑后重新投稿</button>
        <a v-if="result.url" :href="result.url">查看讲座文档</a>
      </article>
    </form>
    <form v-else-if="!signed" @submit.prevent="run(login)">
      <label>管理员账号<input v-model.trim="name" autocomplete="username" required></label>
      <div>
        <label for="talk-password">密码</label>
        <div class="password">
          <input id="talk-password" v-model="password" :type="showPassword?'text':'password'" autocomplete="current-password" required>
          <button type="button" :aria-pressed="showPassword" :aria-label="showPassword?'隐藏密码':'显示密码'"
            :title="showPassword?'隐藏密码':'显示密码'" @click="showPassword=!showPassword">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <template v-if="showPassword">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/>
                <circle cx="12" cy="12" r="3"/>
              </template>
              <path v-else d="M3 3l18 18M9.8 5.3A11 11 0 0 1 12 5c6.4 0 10 7 10 7a19 19 0 0 1-3.2 4.1M6.2 6.8A19 19 0 0 0 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1.1M10 10a3 3 0 0 0 4 4"/>
            </svg>
          </button>
        </div>
      </div>
      <button class="primary">登录</button>
    </form>
    <template v-else-if="!active">
      <form v-if="mode==='library'" class="bar" @submit.prevent="run(()=>load())">
        <input v-model="search" placeholder="搜索讲座或主讲人" aria-label="搜索讲座"><button>搜索</button>
      </form>
      <p v-if="!busy && !rows.length">暂无记录</p>
      <button v-for="r in rows.slice(0,20)" :key="r.filename || r.id" class="row"
        @click="active={...r,originalTitle:r.title,originalPoster:r.poster}; reason='';message=error=''">
        {{ r.deleting ? '【待删除】' : '' }}{{ r.title || r.note || '海报投稿' }}
        <small>{{ r.filename || new Date(r.created).toLocaleString() + ' · ' + r.id }}</small>
      </button>
      <div class="bar">
        <button v-if="offset" @click="run(()=>load(mode,offset-20))">上一页</button>
        <button @click="run(()=>load(mode,offset))">刷新</button>
        <button v-if="rows.length>20" @click="run(()=>load(mode,offset+20))">下一页</button>
      </div>
    </template>
    <article v-else>
      <button @click="active=null">← 返回列表</button>
      <form v-if="mode==='library'" @submit.prevent="run(()=>save('edit'))">
        <strong>{{ active.title }}</strong>
        <small v-if="active.draft_id">将替换原讲座 · {{ active.originalTitle }}</small>
        <p v-if="active.deleting">此讲座已提交删除，等待合并。</p>
        <template v-else>
        <label>海报链接<input v-model.trim="active.poster" type="url" required @input="broken=false"></label>
        <div class="poster">
          <a v-if="!broken && (localPoster || active.poster?.startsWith('https://'))" :href="localPoster || active.poster" target="_blank" rel="noopener" referrerpolicy="origin">
            <img :src="localPoster || active.poster" alt="讲座海报，点击查看原图" referrerpolicy="origin" @error="broken=true">
          </a>
          <a v-else-if="publishedPoster" :href="publishedPoster" target="_blank" rel="noopener noreferrer">在南科手册查看海报 ↗</a>
          <span v-else>无法预览海报，请检查链接或更换图片。
            <a v-if="active.poster?.startsWith('https://')" :href="active.poster" target="_blank" rel="noopener" referrerpolicy="origin">打开原图</a>
          </span>
        </div>
        <label>替换海报 · JPG、PNG 或 WebP，最多 10 MB
          <input type="file" accept="image/jpeg,image/png,image/webp" @change="choosePoster">
        </label>
        <div v-if="replacement">
          <span>{{ replacement.name }} · 预览中</span>
          <div class="bar">
            <button type="button" @click="run(()=>uploadPoster(false))">仅上传替换海报</button>
            <button type="button" class="primary" @click="run(()=>uploadPoster(true))">上传并重新生成文案</button>
            <button type="button" @click="clearPoster">取消替换</button>
          </div>
        </div>
        <div v-if="active.header" class="draft">{{ active.header.split('\n').filter(line=>line.startsWith('* ')).map(line=>line.slice(2)).join('\n') }}</div>
        <label>主讲人简介<textarea v-model="active.bio" rows="7" maxlength="10000"/></label>
        <label>讲座简介<textarea v-model="active.abstract" rows="8" maxlength="10000"/></label>
        <button class="primary" :disabled="busy || !!replacement || deleting">保存并提交发布</button>
        <div v-if="!active.draft_id && !replacement" class="danger-zone">
          <button v-if="!deleting" type="button" class="danger" @click="deleting=true">删除讲座</button>
          <template v-else>
            <p>确认删除《{{ active.originalTitle }}》？合并后，讲座正文和两份目录中的条目将移除，原海报文件会保留。</p>
            <div class="bar">
              <button type="button" @click="deleting=false">取消</button>
              <button type="button" class="danger" @click="run(removeTalk)">确认删除</button>
            </div>
          </template>
        </div>
        </template>
      </form>
      <template v-else>
        <p>{{ active.id }} · {{ labels[mode] }}</p>
        <p>说明 · {{ active.note || '无' }}<br>联系方式 · {{ active.contact || '无' }}</p>
        <p v-if="active.issue_url"><a :href="active.issue_url" target="_blank" rel="noopener noreferrer">查看 GitHub 审核记录 ↗</a></p>
        <p v-if="active.pr">发布 PR #{{ active.pr }}<span v-if="mode==='checks_failed'"> · 请检查 GitHub 构建结果，合并或关闭该 PR。</span></p>
        <p v-if="active.reviewer">{{ active.reviewer }} · {{ active.reason || '已审核' }}</p>
        <img v-if="!['rejected','published','withdrawn'].includes(mode)" crossorigin="use-credentials" :src="api+'/image/'+active.id" alt="投稿海报">
        <template v-if="['pending','failed'].includes(mode)">
          <label>审核意见（投稿人可见，驳回必填）<textarea v-model.trim="reason" maxlength="300"/></label>
          <div class="bar">
            <button class="primary" @click="run(()=>save('approve'))">{{ mode==='failed'?'重新处理':'通过并生成文案' }}</button>
            <button :disabled="!reason" @click="run(()=>save('reject'))">驳回</button>
          </div>
        </template>
      </template>
    </article>
  </section>
</template>

<style scoped>
.desk { --accent: var(--vp-c-accent, #167960); overflow-wrap:anywhere }
.desk[aria-busy=true] { pointer-events:none; opacity:.72 }
.bar { display:flex; flex-wrap:wrap; gap:.6rem; align-items:center; margin:1rem 0 }
form, article { display:grid; gap:1rem; margin:1.25rem 0; grid-template-columns:minmax(0,1fr) }
input,textarea,button { font:inherit; color:inherit; background:transparent; border:1px solid #87969b80;
  border-radius:8px; box-sizing:border-box; padding:.65rem .9rem }
.contact { min-width:0; margin:0; padding:0; border:0 }
.contact legend { padding:0 }
.contact-row { display:flex; margin-top:.4rem; border:1px solid #87969b80; border-radius:8px }
.contact-row:focus-within { border-color:var(--accent) }
.contact-row select { flex:0 0 4.8rem; width:4.8rem; padding:0 .55rem; border:0; border-right:1px solid #87969b60;
  border-radius:7px 0 0 7px; font:inherit; color:inherit; background-color:var(--vp-c-bg-alt); cursor:pointer }
.contact-row input { min-width:0; margin:0; border:0; border-radius:0 7px 7px 0 }
.password { position:relative; margin-top:.4rem }
.password input { margin:0; padding-right:3rem }
.password button { position:absolute; inset:0 0 0 auto; display:grid; place-items:center; width:44px; padding:0; border:0; opacity:.7 }
.password button:hover { opacity:1; color:var(--accent) }
.poster { display:grid; place-items:center; padding:.75rem; background:#83959c12; border-radius:10px }
.poster img { max-height:360px; object-fit:contain }
.danger { color:#be3e34; border-color:currentColor }
.danger-zone { border-top:1px solid #87969b60; padding-top:1rem }
.draft { white-space:pre-wrap; font:inherit; line-height:1.55 }
input,textarea { width:100%; margin-top:.4rem; display:block }
button { cursor:pointer; justify-self:start }
button:hover { border-color:var(--accent) }
button:disabled { opacity:.5; cursor:default }
.primary { background:var(--accent); color:white; border-color:transparent }
.row { display:block; width:100%; margin:.6rem 0; text-align:left }
small { display:block; opacity:.75; margin-top:.4rem }
[role=alert] { color:#c54a38 }
img { width:100%; height:auto }
</style>
