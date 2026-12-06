import { fetchJson } from '../http.js'

const SEARCH = 'https://music.163.com/api/search/get/web?csrf_token=&type=1&offset=0&limit=20&s='

/** 网易云公开 Web 搜索接口；返回统一曲目结构 */
export async function search(keyword) {
  const json = await fetchJson(SEARCH + encodeURIComponent(keyword), {
    headers: { Referer: 'https://music.163.com/' },
    timeoutMs: 6000,
  })
  const songs = json?.result?.songs ?? []
  const tracks = songs.map((s) => ({
    source: 'netease',
    id: String(s.id ?? ''),
    title: s.name ?? '',
    artist: (s.artists ?? []).map((a) => a.name).filter(Boolean).join(' / '),
    album: s.album?.name ?? '',
    durationSec: Math.round((s.duration ?? 0) / 1000),
    cover: s.album?.picUrl || s.album?.img1v1Url || '',
    // 免费曲目可走外链试听；VIP 曲目外链可能受限，前端会回退到原平台链接
    playUrl: s.id ? `https://music.163.com/song/media/outer/url?id=${s.id}.mp3` : null,
    sourceUrl: s.id ? `https://music.163.com/song?id=${s.id}` : '',
    vip: (s.fee ?? 0) > 0,
  }))
  return {
    tracks,
    status: 'ok',
    message: '',
    searchUrl: `https://music.163.com/#/search/m/?s=${encodeURIComponent(keyword)}&type=1`,
  }
}

export const meta = { id: 'netease', label: '网易云' }
