import https from 'node:https'
import http from 'node:http'

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; MusicSearch/1.0; +https://example.local)',
  'Accept': 'application/json,text/plain,*/*',
}

/**
 * 拉取文本，带超时；跟随一次 3xx 重定向（用于试听地址解析）。
 * 失败统一抛错，由上层适配器降级为空结果。
 */
export function fetchText(url, { headers = {}, timeoutMs = 6000, redirects = 1 } = {}) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http
    const req = lib.get(url, { headers: { ...DEFAULT_HEADERS, ...headers } }, (res) => {
      const location = res.headers.location
      if (res.statusCode >= 300 && res.statusCode < 400 && location && redirects > 0) {
        res.resume()
        const next = location.startsWith('http') ? location : new URL(location, url).toString()
        return resolve(fetchText(next, { headers, timeoutMs, redirects: redirects - 1 }))
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume()
        return reject(new Error('HTTP ' + res.statusCode))
      }
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
    })
    req.setTimeout(timeoutMs, () => req.destroy(new Error('请求超时')))
    req.on('error', reject)
  })
}

export async function fetchJson(url, opts) {
  const text = await fetchText(url, opts)
  return JSON.parse(text)
}
