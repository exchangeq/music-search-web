/** 轻量内存缓存：检索结果短 TTL 复用，降低重复请求、加快二次搜索 */
export class TtlCache {
  constructor(ttlMs = 5 * 60 * 1000, max = 200) {
    this.ttlMs = ttlMs
    this.max = max
    this.map = new Map()
  }

  get(key) {
    const hit = this.map.get(key)
    if (!hit) return undefined
    if (Date.now() - hit.at > this.ttlMs) {
      this.map.delete(key)
      return undefined
    }
    return hit.value
  }

  set(key, value) {
    if (this.map.size >= this.max) {
      const oldest = this.map.keys().next().value
      this.map.delete(oldest)
    }
    this.map.set(key, { at: Date.now(), value })
  }
}
