<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { usePageData, useRoute, useRouter } from 'vuepress/client'
import { posterWindowStart } from '../posterWindow.mjs'
import TalkCover from './TalkCover.vue'

const page = usePageData()
const route = useRoute()
const router = useRouter()
const talks = computed(() => page.value.talks || [])
const mounted = ref(false)
const wall = computed(() => mounted.value && route.query.view === 'posters')
const today = ref('')
const toolbar = ref()
const windowEnd = ref('')
const visibleTalks = computed(() => {
  if (!wall.value) return talks.value
  const start = posterWindowStart(windowEnd.value || today.value)
  return talks.value.filter(t => t.day >= start)
})
// The directory is newest first. Skip gaps such as summer holidays.
const nextTalk = computed(() => talks.value[visibleTalks.value.length])
const runDate = computed(() => {
  const dates = visibleTalks.value.map(t => t.day)
  return dates.filter(date => date >= today.value).at(-1) || dates[0]
})
const months = computed(() => {
  const groups = new Map()
  for (const talk of visibleTalks.value) {
    const key = talk.day.slice(0,7)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(talk)
  }
  return Array.from(groups, ([key, items]) => ({ key, items }))
})
function monthLabel(key) {
  return key.slice(0,4) + ' 年 ' + Number(key.slice(5)) + ' 月'
}
function switchView(show) {
  if (wall.value === show) return
  const query = { ...route.query }
  windowEnd.value = ''
  if (show) query.view = 'posters'
  else delete query.view
  router.replace({ path: route.path, query })
}
async function jump(date) {
  await nextTick()
  const root = toolbar.value.parentElement
  const target = wall.value
    ? root.querySelector('[data-talk-date="' + date + '"]')
    : Array.from(root.querySelectorAll('h2')).find(h => h.textContent.trim().startsWith(date))
  target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
onMounted(() => {
  today.value = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' }).format(new Date())
  mounted.value = true
})
</script>

<template>
  <div ref="toolbar" class="talk-tools" :class="{ 'is-wall': wall }">
    <div class="views" role="group" aria-label="讲座展示方式">
      <button type="button" :aria-pressed="!wall" @click="switchView(false)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5h10M7 10h10M7 15h10M3 5h.3M3 10h.3M3 15h.3"/></svg>
        列表
      </button>
      <button type="button" :aria-pressed="wall" @click="switchView(true)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><rect v-for="(xy,i) in [[3,3],[11,3],[3,11],[11,11]]" :key="i" :x="xy[0]" :y="xy[1]" width="5.8" height="5.8" rx="1"/></svg>
        海报墙
      </button>
    </div>
    <a class="submit-talk" href="/study/talks/upload.html">
      海报投稿与进度查询
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>
    </a>
    <div class="date-tools" v-if="today && runDate">
      <button type="button" @click="jump(runDate)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2v4m6-4v4M7 12h2"/></svg>
        跳到今天
      </button>
      <span v-if="runDate!==today">今天暂无讲座，最近一场在 {{ runDate }}</span>
      <span v-else>{{ today }}</span>
      <select v-if="wall" aria-label="跳转月份" value="" @change="jump($event.target.value); $event.target.value=''">
        <option value="" disabled>跳转月份</option>
        <option v-for="month in months" :key="month.key" :value="month.key">{{ monthLabel(month.key) }}</option>
      </select>
    </div>
  </div>
  <div v-if="wall" class="poster-wall">
    <section v-for="month in months" :key="month.key" :aria-label="monthLabel(month.key)">
      <div class="month-heading" :data-talk-date="month.key" role="heading" aria-level="2">
        {{ monthLabel(month.key) }} <span>{{ month.items.length }} 场</span>
      </div>
      <div class="poster-grid">
        <TalkCover v-for="(talk,index) in month.items" :key="talk.href" :talk="talk" :index="index"/>
      </div>
    </section>
    <p v-if="!months.length" class="no-talks">最近 30 天暂无讲座</p>
    <button v-if="nextTalk" type="button" class="more-talks" @click="windowEnd = nextTalk.day">
      加载更多
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    </button>
  </div>
</template>

<style>
/* 保留静态目录及锚点，让默认列表在禁用 JavaScript 时仍然可用。 */
#content > .talk-tools.is-wall ~ :is(h2,ul) { display:none }
.vp-page [vp-content]:has(.talk-tools.is-wall) { max-width:1100px }
</style>
<style scoped>
.talk-tools { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:1rem .5rem; margin:1.3rem 0 1.7rem; font-size:.9rem }
.talk-tools button, .submit-talk { display:inline-flex; align-items:center; justify-content:center; gap:.42rem; font:inherit; cursor:pointer; border:0; color:inherit; background:none }
.talk-tools svg { width:1.15em; height:1.15em; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round }
.views { display:flex; padding:4px; background:var(--vp-c-bg-alt,#8881); border:1px solid var(--vp-c-border); border-radius:12px }
.views button { padding:.5rem .95rem; border-radius:8px; font-weight:600; color:var(--vp-c-text-mute) }
.views button:hover { color:var(--vp-c-accent) }
.views button[aria-pressed=true] { background:#22694f; color:white; box-shadow:0 2px 4px #11372d1a }
.talk-tools .submit-talk,.date-tools button { color:var(--vp-c-accent); font-weight:600 }
.date-tools { display:flex; width:100%; align-items:center; gap:.3rem .8rem; flex-wrap:wrap; font-size:.85rem }
.date-tools button { padding:0; min-height:2rem }
.date-tools span { color:var(--vp-c-text-mute) }
.date-tools select { border:1px solid var(--vp-c-border); padding:.33rem .6rem; color:inherit; background:var(--vp-c-bg); border-radius:7px; margin-left:auto; font:inherit; cursor:pointer }
.month-heading { scroll-margin-top:5rem; display:flex; align-items:baseline; gap:.7rem; margin:1.8rem 0 1rem; font-size:1.35rem; font-weight:700 }
.month-heading span { font-size:.83rem; font-weight:400; color:var(--vp-c-text-mute) }
.month-heading::after { content:''; flex:1; align-self:center; border-top:1px solid var(--vp-c-border) }
.no-talks { text-align:center; color:var(--vp-c-text-mute) }
.more-talks { display:flex; align-items:center; gap:.5rem; margin:2rem auto; padding:.65rem 1.6rem; border-radius:10px; border:1px solid var(--vp-c-border); color:var(--vp-c-accent); background:var(--vp-c-bg); cursor:pointer; font:inherit; font-weight:600 }
.more-talks:hover { border-color:currentColor; background:var(--vp-c-bg-alt) }
.more-talks svg { width:1em; fill:none; stroke:currentColor; stroke-width:1.6 }
.poster-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(215px,45%),1fr)); gap:1.8rem 1.2rem }
@media (max-width: 820px) {
  .poster-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.35rem .85rem }
}
@media (max-width: 560px) {
  .talk-tools { font-size:.82rem; gap:.65rem .25rem; margin-bottom:1rem }
  .views button { padding:.45rem .6rem }
  .date-tools span { order:3; width:100%; font-size:.8rem }
  .month-heading { margin:1.25rem 0 .75rem; font-size:1.18rem }
}
@media (max-width: 350px) { .poster-grid { grid-template-columns:1fr } }
</style>
