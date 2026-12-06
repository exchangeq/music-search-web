/**
 * 站点与通道配置（纯前端，无后端）。
 * 部署到 music1.cc.cd 时保持 siteUrl 与实际访问地址一致。
 */
export const CONFIG = {
  siteName: 'PocketMusic',
  siteUrl: 'https://music1.cc.cd',
  searchLimit: 20,
  requestTimeoutMs: 6000,

  /**
   * 跨域代理链：目标站不返回 CORS 头时，浏览器直连会被拦。
   * 顺序执行，任一成功即返回。公共代理不稳定，生产建议自建一个
   * 极简 Worker/Edge 反代，把地址加到列表最前面即可。
   *
   * wrap(目标URL) => 代理完整 URL
   */
  proxies: [
    { id: 'codetabs', wrap: (u) => `https://api.codetabs.com/v1/proxy?quest=${u}` },
    { id: 'allorigins', wrap: (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}` },
    { id: 'corsproxy', wrap: (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}` },
    // 自建示例：
    // { id: 'mine', wrap: (u) => `https://your-worker.example.com/?url=${encodeURIComponent(u)}` },
  ],
}
