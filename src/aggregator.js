import * as netease from './sources/netease.js'
import * as kugou from './sources/kugou.js'
import * as qq from './sources/qq.js'

const SOURCES = [netease, kugou, qq]

/**
 * 并行检索全部来源。
 * 每个来源归一化为：{ tracks, status: ok|blocked|error, message, searchUrl }。
 * 单来源失败不拖垮整体；受限来源单独标注，前端给原平台搜索兜底。
 */
export async function aggregate(keyword) {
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

  return { tracks, sources, total: tracks.length }
}

/** 按需解析试听地址（目前仅酷狗需要二次解析；其余来源直接返回自带 playUrl） */
export async function resolvePlay(source, id) {
  if (source === 'kugou') return { playUrl: await kugou.resolvePlay(id) }
  return { playUrl: null }
}

export const sourceMeta = SOURCES.map((s) => s.meta)
