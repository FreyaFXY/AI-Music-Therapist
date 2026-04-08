import { state } from './state.js';

// 动态识别当前运行环境
const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';

export const config = {
  // 使用 getter 模式支持从 Debug 面板实时覆盖
  get clientId() {
    return state.customSpotifyClientId || '698dc960ad39408b9c7127c17d547859';
  },

  // 核心逻辑：如果是本地开发则用 5173，如果是线上则用当前 URL 的 origin + pathname
  redirectUri: isLocal
    ? 'http://127.0.0.1:5173/'
    : window.location.origin + window.location.pathname.replace(/\/$/, '') + '/',

  // AI 服务配置
  aiProvider: 'qwen', 

  get cloudflareProxyUrl() {
    return state.customCloudflareUrl || 'https://csci534-ai-proxy.zhangjiayi1512.workers.dev/';
  },

  geminiModel: 'gemini-2.5-flash',
  qwenModel: 'qwen-plus',

  getAiBaseUrl: () => {
    return config.cloudflareProxyUrl;
  }
};
