<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ talk: { type: Object, required: true }, index: Number })
const loaded = ref(false)
const failed = ref(false)
const date = computed(() => {
  const day = props.talk.day
  const week = '日一二三四五六'[new Date(day + 'T00:00:00Z').getUTCDay()]
  return day.slice(5).replace('-', '.') + '  周' + week
})
const pattern = computed(() => props.index % 4)
</script>

<template>
  <a class="talk-card" :data-talk-date="talk.day" :href="talk.href"
     :aria-label="[talk.day, talk.time, talk.speaker, talk.title].join(' ')" :title="talk.title">
    <div class="cover" :class="'tone-' + index % 6">
      <div v-if="!loaded" class="typography" aria-hidden="true">
        <div class="eyebrow"><i/>{{ talk.series && talk.series !== talk.title ? talk.series : '南科大 · 学术讲座' }}</div>
        <strong :class="{compact:talk.title.length>24}">{{ talk.title }}</strong>
        <svg class="motif" viewBox="0 0 240 135" fill="none" stroke="currentColor" aria-hidden="true">
          <template v-if="pattern===0">
            <ellipse v-for="n in 17" :key="n" cx="151" cy="106" rx="120" ry="50" :transform="'rotate('+(-62+n*5)+' 151 106)'"/>
          </template>
          <template v-else-if="pattern===1">
            <path v-for="n in 18" :key="n" :d="'M-5 '+(55+n*4)+' Q67 '+(213-6*n)+' 124 '+(76+3*n)+' T255 '+(50+5*n)"/>
          </template>
          <template v-else-if="pattern===2">
            <circle v-for="n in 19" :key="n" :cx="67+5*n" cy="122" :r="13+5.5*n"/>
          </template>
          <template v-else>
            <rect v-for="n in 16" :key="n" :x="34+4*n" :y="15+2*n" width="142" height="142" :transform="'rotate('+(n*3)+' 121 124)'"/>
          </template>
        </svg>
      </div>
      <img v-if="talk.poster && !failed" :src="talk.poster" alt="" referrerpolicy="origin"
        loading="lazy" decoding="async" :class="{loaded}" @load="loaded=true" @error="failed=true">
    </div>
    <time :datetime="talk.day+'T'+talk.time+':00+08:00'">{{ date }}<span>{{ talk.time }}</span></time>
    <span class="caption">{{ loaded ? talk.title : talk.speaker }}</span>
  </a>
</template>

<style scoped>
a.talk-card { display:block; min-width:0; scroll-margin-top:5rem; color:inherit; text-decoration:none!important; container-type:inline-size }
.cover { position:relative; overflow:hidden; aspect-ratio:3/4; border-radius:10px; background:var(--vp-c-bg-alt,#f3f4f2); box-shadow:0 0 0 1px #73827c29,0 3px 9px #1a342b0a }
.cover img { display:block; width:100%; height:100%; object-fit:contain; margin:0; opacity:0 }
.cover img.loaded { opacity:1 }
.tone-0 { --paper:#124e45; --ink:#f2fbef; --accent:#b6edaa }
.tone-1 { --paper:#eee9dc; --ink:#302b26; --accent:#b55531 }
.tone-2 { --paper:#223d74; --ink:#f0f4ff; --accent:#92d8ff }
.tone-3 { --paper:#f6d8c1; --ink:#572b24; --accent:#ad472c }
.tone-4 { --paper:#e0e3f4; --ink:#28284e; --accent:#5054a3 }
.tone-5 { --paper:#682c42; --ink:#fff3ea; --accent:#ffbb94 }
.typography { position:absolute; inset:0; padding:8%; background:var(--paper); color:var(--ink); overflow-wrap:anywhere }
.eyebrow { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:clamp(.66rem,5.2cqw,.9rem); line-height:1.4; font-weight:600; color:var(--accent) }
.eyebrow i { display:inline-block; height:.63em; width:.63em; margin-right:.45em; border-radius:50%; background:currentColor }
.typography strong { display:-webkit-box; -webkit-line-clamp:5; -webkit-box-orient:vertical; overflow:hidden; margin-top:10%; font-size:10cqw; line-height:1.24; letter-spacing:-.025em; font-weight:750 }
.typography strong.compact { font-size:8cqw; -webkit-line-clamp:6 }
.motif { position:absolute; bottom:0; left:0; width:100%; color:var(--accent); stroke-width:1.15 }
time { display:flex; align-items:center; gap:.5rem; font-variant-numeric:tabular-nums; margin:.7rem 0 .25rem; font-size:clamp(.75rem,6.4cqw,.91rem); font-weight:650 }
time span { color:var(--vp-c-accent); margin-left:auto }
.caption { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; color:var(--vp-c-text-mute); font-size:clamp(.78rem,6.2cqw,.94rem); line-height:1.45; overflow-wrap:anywhere }
@media (hover:hover) and (prefers-reduced-motion:no-preference) {
  .cover { transition:transform .18s,box-shadow .18s }
  .talk-card:hover .cover { transform:translateY(-4px); box-shadow:0 7px 19px #102f2924 }
}
.talk-card:focus-visible { outline:3px solid var(--vp-c-accent); outline-offset:5px; border-radius:9px }
</style>
