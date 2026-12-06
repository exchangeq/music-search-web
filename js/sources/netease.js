import { getJson } from '../transport.js'
import { CONFIG } from '../config.js'

const SEARCH = 'https://music.163.com/api/search/get/web?csrf_token=&type=1&offset=0&limit='

/** 网易云公开 Web 搜索接口；跨域需走配置代理链 */
export async function search(keyword) {
  const url = `${SEARCH}${CONFIG.searchLimit}&s=${encodeURIComponent(keyword)}`
  const json = await getJson(url)
  const songs = json?.result?.songs ?? []
  const tracks = songs.map((s) => ({
    source: 'netease',
    id: String(s.id ?? ''),
    title: s.name ?? '',
    artist: (s.artists ?? []).map((a) => a.name).filter(Boolean).join(' / '),
    album: s.album?.name ?? '',
    durationSec: Math.round((s.duration ?? 0) / 1000),
    cover: s.album?.picUrl || s.album?.img1v1Url || '',
    // 免费曲目可走外链试听；<audio> 播放媒体不受 fetch 跨域限制
    playUrl: s.id ? `https://music.163.com/song/media/outer/url?id=${s.id}.mp3` : null,
    sourceUrl: s.id ? `https://music.163.com/song?id=${s.id}` : '',
    vip: (s.fee ?? 0) > 0,
  }))
  return {
    tracks,
    status: songs.length ? 'ok' : 'blocked',
    message: songs.length ? '' : '无结果或被限流',
    searchUrl: `https://music.163.com/#/search/m/?s=${encodeURIComponent(keyword)}&type=1`,
  }
}

export const meta = { id: 'netease', label: '网易云' }
