import { aggregate, sourceMeta } from './aggregator.js'
import { CONFIG } from './config.js'

const $ = (id) => document.getElementById(id)

const qInput = $('q')
const btnSearch = $('btn-search')
const chips = $('chips')
const statusEl = $('status')
const resultsEl = $('results')
const emptyEl = $('empty')

const audio = $('audio')
const player = $('player')
const pCover = $('p-cover')
const pTitle = $('p-title')
const pArtist = $('p-artist')
const pToggle = $('p-toggle')
const pPrev = $('p-prev')
const pNext = $('p-next')
const pSeek = $('p-seek')
const pCur = $('p-cur')
const pDur = $('p-dur')
const pOpen = $('p-open')

let allTracks = []
let sourceMap = {}
let sourceLabels = {}
let activeSource = 'all'
let queue = []
let current = null
let currentIndex = -1
let seeking = false

function fmt(sec) {
  if (!sec || isNaN(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function debounce(fn, wait) {
  let t
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait) }
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]))
}

function initSources() {
  sourceMap = Object.fromEntries(sourceMeta.map((s) => [s.id, { ...s, status: 'idle' }]))
  sourceLabels = Object.fromEntries(sourceMeta.map((s) => [s.id, s.label]))
  renderChips()
}

function renderChips() {
  chips.innerHTML = ''
  const all = document.createElement('button')
  all.className = 'chip active'
  all.dataset.source = 'all'
  all.textContent = '全部'
  chips.appendChild(all)

  for (const s of Object.values(sourceMap)) {
    const b = document.createElement('button')
    b.className = 'chip'
    b.dataset.source = s.id
    if (s.status === 'blocked' || s.status === 'error') b.classList.add('off')
    b.textContent = `${s.label}${s.status === 'ok' ? '' : ' ⚠'}`
    chips.appendChild(b)
  }
}

async function doSearch() {
  const q = qInput.value.trim()
  if (!q) {
    allTracks = []
    render()
    return
  }
  statusEl.innerHTML = '检索中…'
  try {
    const j = await aggregate(q)
    allTracks = j.tracks || []
    sourceMap = Object.fromEntries((j.sources || []).map((s) => [s.id, s]))
    sourceLabels = Object.fromEntries(Object.values(sourceMap).map((s) => [s.id, s.label]))
    renderChips()

    const limited = Object.values(sourceMap).filter((s) => s.status === 'blocked' || s.status === 'error')
    statusEl.innerHTML =
      `共 ${j.total || 0} 条结果` +
      (j.cached ? '（缓存）' : '') +
      (limited.length
        ? '　<span class="warn">' + limited.map((s) => `${s.label}：${escapeHtml(s.message || '暂不可用')}`).join('；') + '</span>'
        : '')
    render()
  } catch (e) {
    statusEl.innerHTML = '<span class="warn">检索失败：' + escapeHtml(e.message) + '</span>'
  }
}

function applyFilter() {
  queue = activeSource === 'all' ? allTracks : allTracks.filter((t) => t.source === activeSource)
}

function trackNode(t, index) {
  const row = document.createElement('div')
  row.className = 'track'

  const cover = t.cover
    ? `<img class="cover" src="${t.cover}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'cover-ph'}))" />`
    : `<div class="cover-ph">♪</div>`

  const badge = `<span class="badge">${sourceLabels[t.source] || t.source}</span>`
  const vip = t.vip ? '<span class="badge vip">VIP</span>' : ''

  row.innerHTML = `
    ${cover}
    <div class="info">
      <div class="title">${badge}${vip}${escapeHtml(t.title)}</div>
      <div class="meta">${escapeHtml(t.artist || '未知歌手')} · ${escapeHtml(t.album || '未知专辑')}</div>
    </div>
    <div class="actions">
      <span class="dur">${fmt(t.durationSec)}</span>
      <button class="play-btn" title="试听">▶</button>
      <a class="open-link" href="${t.sourceUrl}" target="_blank" rel="noopener">原平台 ↗</a>
    </div>`

  row.querySelector('.play-btn').addEventListener('click', () => playAt(index))
  return row
}

function fallbackCard(src) {
  const card = document.createElement('div')
  card.className = 'fallback'
  card.innerHTML = `
    <div class="fallback-icon">🔎</div>
    <div class="fallback-title">${escapeHtml(src.label)} 暂未接入站内检索</div>
    <div class="fallback-msg">${escapeHtml(src.message || '当前网络受限，可前往原平台继续搜索')}</div>
    <a class="fallback-link" href="${src.searchUrl}" target="_blank" rel="noopener">在 ${escapeHtml(src.label)} 搜索 ↗</a>`
  return card
}

function render() {
  applyFilter()
  resultsEl.innerHTML = ''

  const src = sourceMap[activeSource]
  const limited = src && (src.status === 'blocked' || src.status === 'error')

  if (limited) {
    emptyEl.style.display = 'none'
    resultsEl.appendChild(fallbackCard(src))
    return
  }

  emptyEl.style.display = queue.length ? 'none' : 'block'
  queue.forEach((t, i) => resultsEl.appendChild(trackNode(t, i)))
}

function updateMediaSession(t) {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
  const meta = {
    title: t.title,
    artist: t.artist || '未知歌手',
    album: t.album || '',
  };
  if (t.cover) meta.artwork = [{ src: t.cover, sizes: '512x512', type: 'image/png' }];
  navigator.mediaSession.metadata = new MediaMetadata(meta);
  navigator.mediaSession.setActionHandler('play', () => togglePlay());
  navigator.mediaSession.setActionHandler('pause', () => togglePlay());
  navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
  navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
}

async function playAt(index) {
  const t = queue[index]
  if (!t) return
  current = t
  currentIndex = index
  player.hidden = false

  pTitle.textContent = t.title
  pArtist.textContent = `${t.artist || '未知歌手'} · ${sourceLabels[t.source] || t.source}`
  pCover.src = t.cover || ''
  pOpen.href = t.sourceUrl || '#'
  updateMediaSession(t)

  const url = t.playUrl
  if (!url) {
    // 无公开试听：回退原平台，不绕过版权限制
    statusEl.innerHTML = '<span class="warn">该曲目暂不支持站内试听，已为你打开原平台</span>'
    if (t.sourceUrl) window.open(t.sourceUrl, '_blank', 'noopener')
    audio.pause()
    pToggle.textContent = '▶'
    return
  }

  audio.src = url
  try {
    await audio.play()
    pToggle.textContent = '❚❚'
  } catch (e) {
    statusEl.innerHTML = '<span class="warn">试听加载失败：' + escapeHtml(e.message) + '</span>'
  }
}

function togglePlay() {
  if (!current) return
  if (audio.paused) { audio.play(); pToggle.textContent = '❚❚' }
  else { audio.pause(); pToggle.textContent = '▶' }
}

function step(dir) {
  if (!queue.length) return
  const next = (currentIndex + dir + queue.length) % queue.length
  playAt(next)
}

pToggle.addEventListener('click', togglePlay)
pPrev.addEventListener('click', () => step(-1))
pNext.addEventListener('click', () => step(1))

audio.addEventListener('timeupdate', () => {
  if (seeking) return
  pCur.textContent = fmt(audio.currentTime)
  if (audio.duration) pSeek.value = Math.round((audio.currentTime / audio.duration) * 1000)
})
audio.addEventListener('loadedmetadata', () => { pDur.textContent = fmt(audio.duration) })
audio.addEventListener('ended', () => step(1))

function syncMediaState(state) {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = state
}
audio.addEventListener('play', () => syncMediaState('playing'))
audio.addEventListener('pause', () => syncMediaState('paused'))
audio.addEventListener('ended', () => syncMediaState('paused'))
pSeek.addEventListener('input', () => {
  seeking = true
  pCur.textContent = fmt((pSeek.value / 1000) * (audio.duration || 0))
})
pSeek.addEventListener('change', () => {
  if (audio.duration) audio.currentTime = (pSeek.value / 1000) * audio.duration
  seeking = false
})

chips.addEventListener('click', (e) => {
  const b = e.target.closest('.chip')
  if (!b) return
  activeSource = b.dataset.source
  chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === b))
  render()
})

btnSearch.addEventListener('click', doSearch)
qInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch() })
qInput.addEventListener('input', debounce(doSearch, 350))

document.title = `${CONFIG.siteName} · 全网音乐聚合检索`
initSources()
