import { fetchJson } from '../http.js'

const SEARCH = 'https://songsearch.kugou.com/song_search_v2?platform=WebFilter&page=1&pagesize=20&keyword='

/** 酷狗公开搜索接口；试听地址受版权/权限限制，默认回退原平台链接 */
export async function search(keyword) {
  const json = await fetchJson(SEARCH + encodeURIComponent(keyword), {
    headers: { Referer: 'https://www.kugou.com/' },
    timeoutMs: 6000,
  })
  const lists = json?.data?.lists ?? []
  return lists.map((s) => ({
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
}

/** 按需解析酷狗试听地址；失败返回 null，前端回退原平台 */
export async function resolvePlay(hash) {
  if (!hash) return null
  try {
    const json = await fetchJson(
      `https://www.kugou.com/yy/index.php?r=play/getdata&hash=${encodeURIComponent(hash)}&mid=97531&platid=4`,
      { headers: { Referer: 'https://www.kugou.com/' }, timeoutMs: 6000 },
    )
    const url = json?.data?.play_url
    return typeof url === 'string' && url ? url : null
  } catch {
    return null
  }
}

export const meta = { id: 'kugou', label: '酷狗' }
