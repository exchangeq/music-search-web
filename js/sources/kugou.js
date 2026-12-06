import { getJsonp } from '../transport.js'
import { CONFIG } from '../config.js'

const SEARCH = 'https://songsearch.kugou.com/song_search_v2?platform=WebFilter&page=1&pagesize='

/** 酷狗公开搜索接口；支持 JSONP 回调，可在浏览器端绕开 CORS */
export async function search(keyword) {
  const url = `${SEARCH}${CONFIG.searchLimit}&keyword=${encodeURIComponent(keyword)}`
  const json = await getJsonp(url, 'callback')
  const lists = json?.data?.lists ?? []
  const tracks = lists.map((s) => ({
    source: 'kugou',
    id: String(s.FileHash || s.SongID || ''),
    hash: s.FileHash || '',
    title: s.SongName ?? s.FileName ?? '',
    artist: s.SingerName ?? (s.Singers ?? []).map((x) => x.name).join(' / '),
    album: s.AlbumName ?? '',
    durationSec: Number(s.Duration ?? 0),
    cover: s.Image || s.AlbumImage || '',
    playUrl: null, // 试听地址受设备标识/权限门控，纯前端不绕过，回退原平台
    sourceUrl: s.FileHash ? `https://www.kugou.com/song?hash=${s.FileHash}` : '',
    vip: Number(s.Privilege ?? 0) > 0 || Number(s.PayType ?? 0) > 0,
  }))
  return {
    tracks,
    status: lists.length ? 'ok' : 'blocked',
    message: lists.length ? '' : '无结果或被限流',
    searchUrl: `https://www.kugou.com/yy/index.php?r=search/index&keyword=${encodeURIComponent(keyword)}`,
  }
}

export const meta = { id: 'kugou', label: '酷狗' }
