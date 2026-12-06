import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { aggregate, resolvePlay, sourceMeta } from './src/aggregator.js'
import { TtlCache } from './src/cache.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.join(__dirname, 'public')
const PORT = Number(process.env.PORT || 3000)
const SEARCH_TTL = 5 * 60 * 1000

const searchCache = new TtlCache(SEARCH_TTL)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
  const filePath = path.join(PUBLIC_DIR, path.normalize(rel))
  if (!filePath.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { error: '禁止访问' })
  fs.readFile(filePath, (err, data) => {
    if (err) return sendJson(res, 404, { error: '资源不存在' })
    const ext = path.extname(filePath)
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
    res.end(data)
  })
}

function idleSources(status) {
  return sourceMeta.map((m) => ({ ...m, status, message: '', searchUrl: '', count: 0 }))
}

async function handleSearch(res, q) {
  const keyword = (q || '').trim().slice(0, 80)
  if (!keyword) return sendJson(res, 200, { tracks: [], total: 0, sources: idleSources('idle') })

  const cached = searchCache.get(keyword)
  if (cached) return sendJson(res, 200, { ...cached, cached: true })

  try {
    const result = await aggregate(keyword)
    searchCache.set(keyword, result)
    sendJson(res, 200, { ...result, cached: false })
  } catch (err) {
    sendJson(res, 502, { error: err?.message || '聚合检索失败', tracks: [], total: 0, sources: idleSources('error') })
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)

  if (url.pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, sources: sourceMeta })
  }

  if (url.pathname === '/api/search') {
    return handleSearch(res, url.searchParams.get('q'))
  }

  if (url.pathname === '/api/resolve') {
    const source = url.searchParams.get('source')
    const id = url.searchParams.get('id') || ''
    return resolvePlay(source, id)
      .then((r) => sendJson(res, 200, r))
      .catch(() => sendJson(res, 200, { playUrl: null }))
  }

  if (req.method === 'GET') return serveStatic(res, url.pathname)
  sendJson(res, 405, { error: '方法不允许' })
})

server.listen(PORT, () => {
  console.log(`音乐聚合搜索已启动: http://localhost:${PORT}`)
  console.log(`接入来源: ${sourceMeta.map((s) => s.label).join(' / ')}`)
})
