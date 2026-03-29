// 动态识别当前运行环境，自动适配 localhost 或 GitHub Pages
const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';

export const config = {
  clientId: '698dc960ad39408b9c7127c17d547859',
  
  // 核心逻辑：如果是本地开发则用 5173，如果是线上则用当前 URL 的 origin + pathname (包含子目录)
  redirectUri: isLocal 
    ? 'http://127.0.0.1:5173/' 
    : window.location.origin + window.location.pathname.replace(/\/$/, '') + '/',

  // 使用 Vite 环境变量注入（GitHub Actions 构建时提供）
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || 'AIzaSyCHRA1FlCpruJoAwPaI-R9KB2aSwTj-KT0',
  geminiModel: 'gemini-2.5-flash-lite',
};
