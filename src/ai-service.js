import { config } from "./config.js";
import { state } from "./state.js";

/**
 * 核心：通用的 Chat Completion 请求函数
 * 支持直连官方 API (如果提供了 localQwenApiKey) 或通过 Cloudflare Worker 代理
 */
export async function fetchChatCompletion(model, chatMessages, temperature = 0.7) {
    const isDirect = !!state.localQwenApiKey;
    
    // 如果有本地 Key，则直连阿里 DashScope 端点；否则走 Proxy
    const url = isDirect 
        ? "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
        : config.cloudflareProxyUrl.replace(/\/$/, '') + '/chat/completions';

    const authHeader = isDirect
        ? `Bearer ${state.localQwenApiKey}`
        : 'Bearer Cloudflare-Managed-Secret';

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
        },
        body: JSON.stringify({
            model: model,
            messages: chatMessages,
            temperature: temperature,
            enable_search: state.enableAiSearch,
            enable_thinking: state.enableAiThinking
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
}

/**
 * 通用的鲁棒性 JSON 提取辅助函数
 */
export function extractJson(text) {
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
        return JSON.parse(text);
    } catch (err) {
        console.error("JSON Parse Error on text:", text);
        throw err;
    }
}
