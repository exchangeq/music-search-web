import * as netease from './sources/netease.js'
import * as kugou from './sources/kugou.js'
import * as qq from './sources/qq.js'

const SOURCES = [netease, kugou, qq]

/** 并行检索全部来源；单个来源失败不拖垮整体，错误单独回传给前端展示 */
export async function aggregate(keyword) {
  const settled = await Promise.allSettled(SOURCES.map((s) => s.search(keyword)))
  const tracks = []
  const errors = {}

  settled.forEach((r, i) => {
    const meta = SOURCES[i].meta
    if (r.status === 'fulfilled') {
      const seen = new Set()
      for (const t of r.value) {
        const key = `${t.source}:${t.id}`
        if (!t.title || seen.has(key)) continue
        seen.add(key)
        tracks.push(t)
      }
    } else {
      errors[meta.id] = r.reason?.message || '来源暂时不可用'
    }
  })

  return { tracks, errors, total: tracks.length }
}

/** 按需解析试听地址（目前仅酷狗需要二次解析；其余来源直接返回自带 playUrl） */
export async function resolvePlay(source, id) {
  if (source === 'kugou') return { playUrl: await kugou.resolvePlay(id) }
  return { playUrl: null }
}

export const sourceMeta = SOURCES.map((s) => s.meta)
