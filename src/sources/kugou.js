import { fetchJson } from '../http.js'

const SEARCH = 'https://songsearch.kugou.com/song_search_v2?platform=WebFilter&page=1&pagesize=20&keyword='

/** 酷狗公开搜索接口；试听地址受版权/权限限制，按需解析，失败回退原平台 */
export async function search(keyword) {
  const json = await fetchJson(SEARCH + encodeURIComponent(keyword), {
    headers: { Referer: 'https://www.kugou.com/' },
    timeoutMs: 6000,
  })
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
    playUrl: null, // 播放地址需二次解析且常受权限限制，统一走 resolve 接口或原平台
    sourceUrl: s.FileHash ? `https://www.kugou.com/song?hash=${s.FileHash}` : '',
    vip: Number(s.Privilege ?? 0) > 0 || Number(s.PayType ?? 0) > 0,
  }))
  return {
    tracks,
    status: 'ok',
    message: '',
    searchUrl: `https://www.kugou.com/yy/index.php?r=search/index&keyword=${encodeURIComponent(keyword)}`,
  }
}

const PLAY_FIELDS = ['play_url', 'play_backup_url', 'squrl', 'hqurl', 'au_url', 'play_url_320']

function pickPlayUrl(data) {
  if (!data || typeof data !== 'object') return null
  for (const field of PLAY_FIELDS) {
    const v = data[field]
    if (typeof v === 'string' && /^https?:\/\//.test(v)) return v
  }
  // 个别版本把多码率放在嵌套对象里
  for (const v of Object.values(data)) {
    if (typeof v === 'string' && /^https?:\/\/.*\.(mp3|m4a)/.test(v)) return v
  }
  return null
}

/** 按需解析酷狗试听地址：依次尝试 getdata 与 songinfo；失败返回 null，前端回退原平台 */
export async function resolvePlay(hash) {
  if (!hash) return null
  const attempts = [
    `https://www.kugou.com/yy/index.php?r=play/getdata&hash=${encodeURIComponent(hash)}&mid=97531&platid=4`,
    `https://wwwapi.kugou.com/play/songinfo?appid=1014&mid=97531&dfid=-&hash=${encodeURIComponent(hash)}`,
  ]
  for (const url of attempts) {
    try {
      const json = await fetchJson(url, {
        headers: { Referer: 'https://www.kugou.com/' },
        timeoutMs: 6000,
      })
      const found = pickPlayUrl(json?.data)
      if (found) return found
    } catch {
      // 继续下一个入口
    }
  }
  return null
}

export const meta = { id: 'kugou', label: '酷狗' }
