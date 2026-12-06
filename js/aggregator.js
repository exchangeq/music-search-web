import * as netease from './sources/netease.js'
import * as kugou from './sources/kugou.js'
import * as qq from './sources/qq.js'
import { TtlCache } from './cache.js'

const SOURCES = [netease, kugou, qq]
const cache = new TtlCache(5 * 60 * 1000)

/** 浏览器端并行检索全部来源；单源失败不拖垮整体，受限来源单独标注 */
export async function aggregate(keyword) {
  const cached = cache.get(keyword)
  if (cached) return { ...cached, cached: true }

  const settled = await Promise.allSettled(SOURCES.map((s) => s.search(keyword)))
  const tracks = []
  const sources = []

  settled.forEach((r, i) => {
    const meta = SOURCES[i].meta
    let payload
    if (r.status === 'fulfilled') {
      payload = r.value
    } else {
      payload = { tracks: [], status: 'error', message: r.reason?.message || '来源暂时不可用', searchUrl: '' }
    }

    const seen = new Set()
    for (const t of payload.tracks ?? []) {
      const key = `${t.source}:${t.id}`
      if (!t.title || seen.has(key)) continue
      seen.add(key)
      tracks.push(t)
    }

    sources.push({
      id: meta.id,
      label: meta.label,
      status: payload.status,
      message: payload.message || '',
      searchUrl: payload.searchUrl || '',
      count: (payload.tracks ?? []).length,
    })
  })

  const result = { tracks, sources, total: tracks.length }
  cache.set(keyword, result)
  return { ...result, cached: false }
}

export const sourceMeta = SOURCES.map((s) => s.meta)
