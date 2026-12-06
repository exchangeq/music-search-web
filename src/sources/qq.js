import { fetchJson } from '../http.js'

const BASE = 'https://u.y.qq.com/cgi-bin/musicu.fcg?data='

/**
 * QQ 音乐公开 fcg 网关；该接口对签名/参数较敏感，
 * 任何非零 code 都按“本来源暂不可用”降级为空，不影响其它来源。
 */
export async function search(keyword) {
  const data = {
    search: {
      module: 'search.soso',
      method: 'GetSearchResult',
      param: { w: keyword, n: 20, p: 1 },
    },
  }
  const json = await fetchJson(BASE + encodeURIComponent(JSON.stringify(data)), {
    headers: { Referer: 'https://y.qq.com/' },
    timeoutMs: 6000,
  })
  if (json?.search?.code !== 0) return []
  const list = json?.search?.data?.body?.song?.list ?? []
  return list.map((s) => {
    const albummid = s.albummid || ''
    return {
      source: 'qq',
      id: String(s.songmid || s.songid || ''),
      title: s.songname ?? '',
      artist: (s.singer ?? []).map((x) => x.name).filter(Boolean).join(' / '),
      album: s.albumname ?? '',
      durationSec: Number(s.interval ?? 0),
      cover: s.imageUrl || (albummid ? `https://imgcache.qq.com/music/photo/album_${albummid}/300/300.jpg` : ''),
      playUrl: null, // QQ 试听需 vkey 签名，不做绕过，统一跳原平台
      sourceUrl: s.songmid ? `https://y.qq.com/n/ryqq/songDetail/${s.songmid}` : '',
      vip: Number(s.pay?.payalbum ?? 0) > 0 || Number(s.pay?.paytrack ?? 0) > 0,
    }
  })
}

export const meta = { id: 'qq', label: 'QQ 音乐' }
