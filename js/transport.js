import { CONFIG } from './config.js'

async function directJson(url, timeoutMs) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return await r.json()
  } finally {
    clearTimeout(timer)
  }
}

/** JSONP 通道：目标站支持 callback 包裹时，用 <script> 绕开 CORS，无需代理 */
export function jsonp(url, callbackParam = 'callback', timeoutMs = CONFIG.requestTimeoutMs) {
  return new Promise((resolve, reject) => {
    const cb = '__pf_jsonp_' + Math.random().toString(36).slice(2)
    const script = document.createElement('script')
    let settled = false
    const cleanup = () => {
      if (settled) return
      settled = true
      delete window[cb]
      script.remove()
      clearTimeout(timer)
    }
    const timer = setTimeout(() => { cleanup(); reject(new Error('JSONP 超时')) }, timeoutMs)
    window[cb] = (data) => { cleanup(); resolve(data) }
    script.onerror = () => { cleanup(); reject(new Error('JSONP 加载失败')) }
    const sep = url.includes('?') ? '&' : '?'
    script.src = `${url}${sep}${callbackParam}=${cb}`
    document.head.appendChild(script)
  })
}

/** JSON 通道：先直连，失败再按配置走代理链兜底 */
export async function getJson(url, opts = {}) {
  const timeoutMs = opts.timeoutMs || CONFIG.requestTimeoutMs
  try {
    return await directJson(url, timeoutMs)
  } catch {
    // 直连被跨域/网络拦截，继续代理链
  }
  let last
  for (const p of CONFIG.proxies) {
    try {
      return await directJson(p.wrap(url), timeoutMs)
    } catch (e) {
      last = e
    }
  }
  throw last || new Error('所有通道均失败')
}

export const getJsonp = jsonp
