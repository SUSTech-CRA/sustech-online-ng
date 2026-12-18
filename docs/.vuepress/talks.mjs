import { readFile } from 'node:fs/promises'
import { sanitizeFileName } from 'vuepress/utils'
import { dirname, join } from 'node:path'

// 目录决定收录范围、顺序和时间，详情页提供海报与题目。浏览器无须逐篇请求 Markdown。
export async function collectTalks(index, readDetail) {
  const entries = [...index.matchAll(/^- (\d\d:\d\d) - \[(.+)\]\(([^/\\\r\n]+\.md)\)\s*$/gm)]
  return Promise.all(entries.map(async ([, time, label, filename]) => {
    const day = filename.slice(0, 10)
    const md = await readDetail(filename)
    const series = label.match(/^《(.+?)》/)?.[1] || ''
    const plain = label.replace(/^《.+?》/, '')
    const speaker = plain.split('：')[0]
    const title = md.match(/^\*\s*题目[:：][ \t]*(.+)$/m)?.[1]?.trim() || plain.slice(plain.indexOf('：') + 1)
    const section = md.split(/^##\s+海报链接[ \t]*\r?$/m)[1]?.split(/^## /m)[0] || ''
    const poster = section.match(/!\[[^\]]*\]\((https:\/\/[^\s]+?)\s*\)[ \t]*\r?$/m)?.[1] || ''
    const href = '/study/talks/' + encodeURIComponent(sanitizeFileName(filename.slice(0, -3))) + '.html'
    return { day, time, series, title, speaker, poster, href }
  }))
}

export async function extendTalkIndex(page) {
  if (!['study/talks/README.md', 'study/talks/talks-wx.md'].includes(page.filePathRelative)) return
  const dir = dirname(page.filePath)
  const index = await readFile(page.filePath, 'utf8')
  page.data.talks = await collectTalks(index, async file => {
    try { return await readFile(join(dir, file), 'utf8') }
    catch (error) {
      if (error.code === 'ENOENT') return ''
      throw error
    }
  })
}
