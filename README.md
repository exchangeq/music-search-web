# PocketMusic · 全网音乐聚合检索（纯前端静态站）

目标域名：**`https://music1.cc.cd`**

一个**纯前端**音乐元数据聚合检索站：无后端服务、无构建步骤、无 npm 依赖，原生 ES Module + 静态资源，可直接托管到任意静态空间。并行接入 **网易云 / 酷狗 / QQ 音乐** 公开搜索接口，网页端检索、筛选、试听（公开免费片段）或跳转原平台。

> 仅聚合**公开元数据**并提供官方跳转；不存储音频、不破解 VIP、不下载付费版权内容。版权归各平台及权利人所有。

## 当前部署状态

- 线上地址：**https://music1.cc.cd/**（GitHub Pages，Actions 工作流发布，HTTPS 强制开启，证书已签发）
- 备用别名：`https://exchangeq.github.io/music-search-web/`（会 301 跳转到自定义域名）
- 仓库：https://github.com/exchangeq/music-search-web

## 功能

- 🔎 **并行检索**：多来源同时请求，单源失败不影响整体；结果带来源标识与 VIP 标记。
- ⚡ **快**：并发请求 + 每源 6s 超时 + 内存 TTL 缓存（5 分钟）；输入 350ms 防抖。
- 🏷 **来源筛选**：全部 / 网易云 / 酷狗 / QQ 音乐；受限来源标 ⚠，提供原平台搜索兜底入口。
- 🎧 **站内试听**：可公开试听的曲目在底部播放器播放；无公开试听的回退原平台，不绕过版权限制。
- 📱 **响应式 + PWA**：桌面与手机浏览器均可使用；可「添加到主屏幕」以独立应用窗口启动，外壳可离线打开，锁屏/通知栏可控制播放。
- 🔌 **媒体会话**：接入系统 Media Session，锁屏与通知栏显示曲目信息，支持播放/暂停/上一首/下一首。

## 技术形态

- 纯静态：`index.html` + `css/` + `js/`（浏览器原生 ES Module）。
- 无 Node 服务、无 `npm install`、无打包构建；部署即上传文件。
- 传输层 `js/transport.js`：直连 → JSONP → 可配置代理链逐级兜底。
- 检索缓存在浏览器内存中（`js/cache.js`）。

## 本地预览

任意静态服务器即可（仅本地预览用，不属于站点后端）：

```bash
# Python
python3 -m http.server 3000

# 或 Node（任选其一，不参与构建）
npx serve .
```

打开 <http://localhost:3000>。

## 目录结构

```
music-search-web/
├── index.html              # 页面入口（相对路径引用，兼容子路径/自定义域名）
├── manifest.webmanifest     # PWA 清单：名称、图标、独立窗口、主题色
├── sw.js                   # Service Worker：外壳离线缓存 + 静态资源 SWR
├── icons/                  # PWA 图标（192 / 512 / maskable）
├── css/
│   └── styles.css
├── js/
│   ├── config.js           # 站点域名、检索条数、跨域代理链配置
│   ├── transport.js        # 直连 / JSONP / 代理链传输
│   ├── cache.js            # TTL 内存缓存
│   ├── aggregator.js       # 浏览器端多源聚合
│   ├── app.js              # UI 交互、播放器与媒体会话
│   └── sources/
│       ├── netease.js      # 网易云适配器
│       ├── kugou.js         # 酷狗适配器（JSONP）
│       └── qq.js            # QQ 音乐适配器（受限降级）
├── .github/workflows/
│   └── deploy-pages.yml     # GitHub Pages 自动部署
└── README.md
```

## 安装为移动应用（PWA）

站点是**可安装的 PWA**，无需打包 APK 即可在手机上以应用形式使用：

- **Android（Chrome / Edge）**：打开 `https://music1.cc.cd/` → 浏览器菜单 →「添加到主屏幕 / 安装应用」。安装后桌面出现独立图标，以全屏独立窗口启动，不显示浏览器地址栏。
- **iOS（Safari）**：分享 →「添加到主屏幕」；受系统限制，后台播放能力弱于 Android。
- **离线**：Service Worker 只缓存本站应用外壳（HTML/CSS/JS/图标），二次打开即使断网也能进入界面；检索结果与试听音频仍需联网，第三方版权内容不进缓存。
- **锁屏控制**：播放时系统通知 / 锁屏媒体卡片显示标题、歌手与封面，可暂停、切歌。

> PWA 在 Android 上安装体验已接近原生应用；若后续需要独立签名 APK（WebView 壳、自有图标与包名），可在 PWA 基础上再包一层，站点代码无需重写。

## 检索通道与来源现状（如实说明）

| 来源 | 站内检索 | 站内试听 | 通道方式 | 受限时兜底 |
| --- | --- | --- | --- | --- |
| 网易云 | ⚠️ 需可用跨域通道 | ✅ 免费曲目外链试听（`<audio>` 不受 fetch 跨域限制），VIP 受限 | 直连失败走代理链 | 原平台歌曲页 / 站内搜索 |
| 酷狗 | ✅ JSONP 可用 | ⚠️ 试听受设备标识/权限门控，纯前端不绕过 | JSONP 回调绕开 CORS | 原平台搜索 / 歌曲页 |
| QQ 音乐 | ⛔ 需登录态/签名，当前网络受限 | ⛔ 试听需 vkey 签名，不做绕过 | 直连 + 代理链，失败降级 | 跳转 QQ 站内搜索 |

### 关于跨域（CORS）

三家目标站都不返回 `Access-Control-Allow-Origin` 头，浏览器 `fetch` 直连会被拦。纯前端的处理顺序：

1. **JSONP**：目标站支持 `callback` 包裹时（酷狗已验证），用 `<script>` 标签取数，无需代理。
2. **代理链**：在 `js/config.js` 的 `proxies` 里按顺序配置公共/自建代理，任一成功即返回。
3. **兜底**：通道全部失败时，该来源标受限，前端给原平台搜索链接。

> 公共代理（codetabs / allorigins / corsproxy 等）不稳定，且常拦截数据中心 IP。**生产建议自建一个极简 Worker / Edge 反代**，把地址加到 `proxies` 最前面：
>
> ```js
> { id: 'mine', wrap: (u) => `https://your-worker.example.com/?url=${encodeURIComponent(u)}` }
> ```
>
> 该 Worker 是独立的极小转发服务，主站本身仍是纯静态。

## 部署

### 国外静态托管

**GitHub Pages（仓库已配 Actions，推送到 `main` 自动发布）**

1. 仓库 → Settings → Pages → Source 选 **GitHub Actions**。
2. 自定义域名填 `music1.cc.cd`，勾选 HTTPS。
3. DNS 按下方记录指向 Pages。

**其他国外平台**：Cloudflare Pages、Vercel、Netlify 均选「静态站点 / 无构建命令」，发布目录为仓库根目录。

### 国内静态托管

- **Gitee Pages**：仓库导入 Gitee，开启 Gitee Pages，填写自定义域名。
- **对象存储 + CDN**：阿里云 OSS / 腾讯云 COS 开静态网站托管，绑 CDN 加速域名，上传根目录文件。
- **备案**：国内服务器 / 国内 CDN 节点 + 可解析域名，上线前需完成 **ICP 备案**；未备案只能用海外节点。

### DNS 记录（`music1.cc.cd`）

| 记录类型 | 主机记录 | 记录值 | 适用场景 |
| --- | --- | --- | --- |
| CNAME | `music1` | GitHub Pages / Cloudflare Pages / 平台分配域名 | 平台托管（推荐） |
| A | `music1` | 静态空间 / 自定义反代公网 IPv4 | 自有静态服务器 |

> `cc.cd` 若由免费子域服务商提供，在其后台添加对应子域解析即可；只支持 CNAME 时不要填根域记录。接入后把 `js/config.js` 里的 `siteUrl` 与实际访问地址保持一致。

## 合规边界

- 仅索引与展示平台**公开可见**的歌曲信息（标题、歌手、专辑、时长、封面）。
- 试听仅使用平台公开可访问的免费片段；**不做** VIP 破解、加密流绕过、付费音频下载或二次分发。
- 若权利人认为信息展示不当，可联系下线对应适配器/来源。

## 后续计划

- 🔧 按需补充新来源适配器：在 `js/sources/` 新增文件，并在 `js/aggregator.js` 的 `SOURCES` 注册。
- 可选：在 PWA 外层再包一个签名 APK（WebView 壳、自有包名与启动图标），需要离线包分发时再做。
