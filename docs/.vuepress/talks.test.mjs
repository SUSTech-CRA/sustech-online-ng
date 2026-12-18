import { posterWindowStart } from './posterWindow.mjs'
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { sanitizeFileName } from 'vuepress/utils'
import { collectTalks, extendTalkIndex } from './talks.mjs'

test('titles survive missing details, images outside the poster section are ignored', async () => {
  const index = '- 10:15 - [《数学》李某：A：B](2026-01-02T10-15-00_李某.md)\r\n- 12:00 - [王某：C](2026-01-01T12-00-00_王某.md)'
  const talks = await collectTalks(index, async name => name.includes('李') ? '![](https://example.org/avatar.jpg)\n* 题目: A：B' : '')
  assert.deepEqual(talks.map(t => t.title), ['A：B','C'])
  assert.deepEqual(talks.map(t => t.poster), ['',''])
  assert.equal(talks[0].speaker, '李某')
  assert.equal(talks[0].time, '10:15')
  assert.equal(talks[0].series, '数学')
})

test('web and WeChat indexes preserve every list entry in order', async () => {
  for (const name of ['README.md', 'talks-wx.md']) {
    const filePathRelative = 'study/talks/' + name
    const filePath = fileURLToPath(new URL('../' + filePathRelative, import.meta.url))
    const page = { data:{}, filePathRelative, filePath }
    await extendTalkIndex(page)
    const rows = (await readFile(filePath, 'utf8')).split('\n').filter(line => line.startsWith('- '))
    assert.equal(page.data.talks.length, rows.length)
    page.data.talks.forEach(({ href, title, day }, i) => {
      assert.equal(decodeURIComponent(href.split('/').pop()), sanitizeFileName(rows[i].split('](').pop().trim().replace(/\.md\)$/, '')) + '.html')
      assert.match(day,/^\d{4}-\d\d-\d\d$/)
      assert.ok(title)
    })
  }
})

test('poster URL is preserved including escape sequences', async () => {
  const [talk] = await collectTalks('- 09:00 - [张：讲座](2026-05-01T09-00-00_张.md)', async () =>
    '## 海报链接\r\n![图](https://example.org/a%20b.jpg?size=2)\r\n')
  assert.equal(talk.poster, 'https://example.org/a%20b.jpg?size=2')
})

test('poster window includes exactly 30 calendar days across month and year boundaries', () => {
  assert.equal(posterWindowStart('2026-12-13'), '2026-11-14')
  assert.equal(posterWindowStart('2026-01-01'), '2025-12-03')
  assert.equal(posterWindowStart('2024-03-29'), '2024-02-29')
})

test('mini program home links to the WeChat lecture index and submission form', async () => {
  const home = await readFile(new URL('../index-wx.md', import.meta.url), 'utf8')
  const links = [...home.matchAll(/href="(\/study\/talks\/[^"]*)"/g)].map(m => m[1])
  assert.deepEqual(links, ['/study/talks/talks-wx.html', '/study/talks/upload.html'])
  const { runInNewContext } = await import('node:vm')
  const helper = await readFile(new URL('./public/wx_helper.js', import.meta.url), 'utf8')
  const context = {
    URL, document: { baseURI: 'https://sustech.online/index-wx.html?utm_source=wx' },
    window: { is_miniprogram: true, location: {}, addEventListener() {} },
    MutationObserver: class { observe() {} }, setInterval() {}, setTimeout() {},
  }
  runInNewContext(helper, context)
  for (const link of links) {
    context.override_onclick({ currentTarget: { getAttribute: () => link } })
    assert.equal(context.window.location.href, link)
  }
})
