import { fetchJson } from '../http.js'

const BASE = 'https://u.y.qq.com/cgi-bin/musicu.fcg'

/**
 * QQ 音乐公开 fcg 网关；该接口对登录态 / 签名 / 反爬较敏感。
 * 非零 code 或接口不可达时，按“本来源受限”降级：不影响其它来源，
 * 前端提供跳转到 QQ 站内搜索的兜底入口。
 */
export async function search(keyword) {
  const data = {
    comm: { g_tk: 5381, uin: '', format: 'json', inCharset: 'utf-8', outCharset: 'utf-8', notice: 0, platform: 'yqq', needNewCode: 1 },
    search: {
      module: 'search.soso',
      method: 'GetSearchResult',
      param: { w: keyword, n: 20, p: 1 },
    },
  }
  const searchUrl = `https://y.qq.com/n/ryqq/search?w=${encodeURIComponent(keyword)}`

  let json
  try {
    json = await fetchJson(BASE + '?data=' + encodeURIComponent(JSON.stringify(data)), {
      headers: { Referer: 'https://y.qq.com/' },
      timeoutMs: 6000,
    })
  } catch (err) {
    return { tracks: [], status: 'blocked', message: '接口不可达，可跳原平台搜索', searchUrl }
  }

  if (json?.search?.code !== 0) {
    return { tracks: [], status: 'blocked', message: '需登录或签名，当前网络受限', searchUrl }
  }

  const list = json?.search?.data?.body?.song?.list ?? []
  const tracks = list.map((s) => {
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
  return { tracks, status: 'ok', message: '', searchUrl }
}

export const meta = { id: 'qq', label: 'QQ 音乐' }
