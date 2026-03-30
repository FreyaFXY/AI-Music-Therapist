// 动态识别当前运行环境，自动适配 localhost 或 GitHub Pages
const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';

export const config = {
  clientId: '698dc960ad39408b9c7127c17d547859',

  // 核心逻辑：如果是本地开发则用 5173，如果是线上则用当前 URL 的 origin + pathname (包含子目录)
  redirectUri: isLocal
    ? 'http://127.0.0.1:5173/'
    : window.location.origin + window.location.pathname.replace(/\/$/, '') + '/',

  // AI 服务配置 (统一使用 Cloudflare Worker 代理进行后端 Key 注入)
  aiProvider: 'qwen', // 默认机器人：'qwen' 或 'gemini'

  // 重要：你需要将这里的 URL 替换为你部署后的 Cloudflare Workers 实际域名
  cloudflareProxyUrl: 'https://csci534-ai-proxy.zhangjiayi1512.workers.dev/',

  geminiModel: 'gemini-2.5-flash',
  qwenModel: 'qwen-plus',

  // 获取 AI BaseURL 的方法 (不再包含 /chat/completions，由 SDK 自动补全)
  getAiBaseUrl: () => {
    return config.cloudflareProxyUrl;
  }
};
