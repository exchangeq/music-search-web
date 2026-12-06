# PocketMusic · 全网音乐聚合检索（Web）

一个零前端构建、零第三方 npm 依赖的音乐元数据聚合检索网站：并行接入 **网易云 / 酷狗 / QQ 音乐** 公开搜索接口，统一归一化后在网页端检索、筛选、试听（公开免费片段）或跳转原平台。

> 目标域名：`https://music1.cc.cd`
>
> 仅聚合**公开元数据**并提供官方跳转；不存储音频、不破解 VIP、不下载付费版权内容。版权归各平台及权利人所有。

## 功能

- 🔎 **全网并行检索**：多来源同时请求，单源失败不影响整体；结果带来源标识与 VIP 标记。
- ⚡ **快**：`Promise.allSettled` 并发 + 每源 6s 超时 + 内存 TTL 缓存（5 分钟）；前端输入 350ms 防抖。
- 🏷 **来源筛选**：全部 / 网易云 / 酷狗 / QQ 音乐 标签切换；受限来源在标签上标 ⚠，并给出原平台搜索兜底入口。
- 🎧 **站内试听**：可公开试听的曲目在底部播放器播放；无公开试听的曲目回退跳转原平台，不绕过版权限制。
- 📱 **响应式**：桌面与手机浏览器均可使用。

## 技术栈

- 后端：Node.js ≥ 18（内置 `http` / `https` / `fs`，**无外部依赖**，无需 `npm install`）
- 前端：原生 HTML / CSS / JavaScript，静态资源由后端直出
- 缓存：进程内 `TtlCache`
- 容器：`Dockerfile`（node:22-alpine，无需装包）

## 快速开始

```bash
# 无需安装依赖
node server.js
# 或指定端口
PORT=8080 node server.js
```

打开 <http://localhost:3000>（或你指定的端口）。

开发模式（文件改动自动重启，需 Node ≥ 18）：

```bash
npm run dev
```

## 目录结构

```
music-search-web/
├── server.js              # HTTP 服务、静态托管、聚合接口
├── Dockerfile             # 零依赖容器镜像
├── package.json
├── src/
│   ├── http.js            # 带超时/重定向的请求封装
│   ├── cache.js           # TTL 内存缓存
│   ├── aggregator.js      # 多源聚合 + 试听地址解析
│   └── sources/
│       ├── netease.js     # 网易云适配器
│       ├── kugou.js       # 酷狗适配器（检索 + 按需解析试听）
│       └── qq.js          # QQ 音乐适配器（受限降级 + 原平台搜索兜底）
└── public/
    ├── index.html
    ├── styles.css
    └── app.js
```

## HTTP 接口

| 路径 | 说明 |
| --- | --- |
| `GET /api/health` | 健康检查，返回接入来源清单 |
| `GET /api/search?q=<关键词>` | 并行检索全部来源，返回归一化曲目 + 各源状态/兜底链接 |
| `GET /api/resolve?source=kugou&id=<hash>` | 按需解析酷狗试听地址（失败返回 `playUrl:null`） |

检索响应中的 `sources[]`：

```json
{
  "id": "qq",
  "label": "QQ 音乐",
  "status": "ok | blocked | error | idle",
  "message": "受限原因说明",
  "searchUrl": "原平台站内搜索兜底链接",
  "count": 0
}
```

归一化曲目字段：

```json
{
  "source": "netease",
  "id": "33894312",
  "title": "歌名",
  "artist": "歌手",
  "album": "专辑",
  "durationSec": 243,
  "cover": "封面图 URL",
  "playUrl": "公开试听地址或 null",
  "sourceUrl": "原平台歌曲页",
  "vip": false
}
```

## 来源与限制（如实说明）

| 来源 | 站内检索 | 站内试听 | 受限时兜底 |
| --- | --- | --- | --- |
| 网易云 | ✅ 可用 | ✅ 免费曲目走外链试听；VIP 曲目外链可能受限 | 原平台歌曲页 |
| 酷狗 | ✅ 可用 | ⚠️ 试听地址受设备标识/权限门控，当前出口解析失败时不强行绕过 | 原平台搜索 / 歌曲页 |
| QQ 音乐 | ⛔ 需登录态/签名，当前网络受限 | ⛔ 试听需 vkey 签名，不做绕过 | 跳转 QQ 站内搜索 |

- 各平台接口可能随时调整；适配器按「失败即降级」设计，新增来源只需在 `src/sources/` 增加文件并在 `aggregator.js` 注册。
- 受限来源不会拖垮整体检索；前端标签标 ⚠，并提供原平台搜索链接。

## 合规边界

- 仅索引与展示平台**公开可见**的歌曲信息（标题、歌手、专辑、时长、封面）。
- 试听仅使用平台公开可访问的免费片段；**不做** VIP 破解、加密流绕过、付费音频下载或二次分发。
- 若权利人认为信息展示不当，可联系下线对应适配器/来源。

## 部署与域名（music1.cc.cd）

### 运行形态

本项目后端需要代理第三方检索/试听接口，**不能纯静态托管**（GitHub Pages / 纯 CDN 静态站不行）。任选其一：

**方式一：Node 直跑（VPS）**

```bash
git clone https://github.com/exchangeq/music-search-web.git
cd music-search-web
PORT=3000 node server.js
```

前面挂 Nginx / Caddy 反代到 3000，并申请 HTTPS 证书。

**方式二：Docker**

```bash
docker build -t pocketmusic .
docker run -d --name pocketmusic -p 3000:3000 pocketmusic
```

**方式三：PaaS**（Railway / Render / Fly 等）：识别 Node 启动命令 `node server.js`，平台会注入 `PORT`；域名走 CNAME 指向平台分配地址。

### DNS 记录（以 `music1.cc.cd` 为例）

| 记录类型 | 主机记录 | 记录值 | 适用场景 |
| --- | --- | --- | --- |
| A | `music1` | 你的 VPS 公网 IPv4 | 自有 VPS |
| CNAME | `music1` | PaaS 提供的域名 | 平台托管 |

> `cc.cd` 若由免费子域服务商提供，在其后台添加对应子域解析即可；若解析只支持 CNAME，则不要填根域记录。

### 备案与访问

- 国内服务器 + 国内可解析域名：上线前需完成 **ICP 备案**。
- 海外 VPS / 海外 PaaS 可免备案，但国内访问稳定性与延迟需自行评估。
- 反向代理务必开启 HTTPS；本站接口已允许跨域（`Access-Control-Allow-Origin: *`），同源部署时无影响。
