import { config } from "./config.js";

// 会话配置
const ENABLE_COMPRESSION = true; // 是否开启智能压缩
const COMPRESSION_THRESHOLD = 15; // 触发压缩的阈值
const DEBUG_MESSAGES = true; // 是否在控制台开启聊天记录可视化调试

// 会话历史记录缓存 (持久化对话上下文)
let messages = [];

/**
 * 核心：手动实现的 Chat Completion 请求 (绕过 OpenAI SDK 以解决 CORS / x-stainless 头部拦截问题)
 */
async function fetchChatCompletion(model, chatMessages, temperature = 0.7) {
    const url = config.cloudflareProxyUrl.replace(/\/$/, '') + '/chat/completions';
    
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            // 这里的 Key 会被我们的 Cloudflare Worker 代理层拦截并替换为真实 Key
            'Authorization': 'Bearer Cloudflare-Managed-Secret' 
        },
        body: JSON.stringify({
            model: model,
            messages: chatMessages,
            temperature: temperature
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    return await response.json();
}

/**
 * 重置聊天历史
 */
export function clearQwenHistory() {
    messages = [];
}

/**
 * 鲁棒性 JSON 提取辅助函数
 */
function extractJson(text) {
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

/**
 * 控制台聊天记录可视化辅助函数
 */
function logHistory() {
    if (!DEBUG_MESSAGES) return;
    console.groupCollapsed("%c AI Chat Context Browser ", "background: #7d5fff; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
    messages.forEach((msg, idx) => {
        const roleStyles = {
            system: "color: #ff4757; font-weight: bold;",
            user: "color: #1e90ff; font-weight: bold;",
            assistant: "color: #2ed573; font-weight: bold;"
        };
        console.log(`%c[${idx}] ${msg.role.toUpperCase()}:`, roleStyles[msg.role] || "color: gray;", msg.content);
    });
    console.groupEnd();
}

/**
 * 可视化：意图探测阶段 (不进入正式 Record)
 */
function logIntentCheck(prompt, qwenResult) {
    if (!DEBUG_MESSAGES) return;
    console.groupCollapsed("%c AI Intent Discovery (Stateless) ", "background: #1e90ff; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
    console.log("%cUser Prompt:", "color: #1e90ff; font-weight: bold;", prompt);
    console.log("%cQwen Result:", "color: #2ed573; font-weight: bold;", qwenResult);
    if (qwenResult.is_recommending) {
        console.log("%cGenerated Queries:", "color: #ffb454; font-weight: bold;", qwenResult.queries);
    } else {
        console.log("%cRecommendation:", "color: gray;", "Skip (No music needed)");
    }
    console.groupEnd();
}

/**
 * 后台摘要压缩工具函数
 */
async function summarizeHistory(messagesToSummarize, lang) {
    try {
        const summarizationPrompt = lang === "zh"
            ? "请将以下对话历史极其简洁地总结为一个段落（100字以内）。重点保留：用户的音乐偏好、目前的情绪状态以及之前提到的核心烦恼。请以‘此前对话摘要：’开头。"
            : "Summarize the following conversation history extremely concisely (within 100 words). Focus on: user music preferences, current emotional state, and core concerns mentioned. Start with 'Summary of previous conversation: '.";

        const data = await fetchChatCompletion(config.qwenModel, [
            { role: "system", content: "You are a helpful assistant that summarizes music therapy conversations." },
            { role: "user", content: `${summarizationPrompt}\n\n${JSON.stringify(messagesToSummarize)}` }
        ]);

        return data.choices[0].message.content;
    } catch (err) {
        console.error("History Summarization Error:", err);
        return null;
    }
}

/**
 * 第一步：意图识别、消息回复与关键词提取 (混合决策层)
 */
export async function getQwenRecommendationQueries(prompt, context = "", lang = "en") {
    try {
        const systemPrompt = lang === "zh"
            ? "你是一位专业的音乐疗护专家。判断用户是否需要音乐推荐。\n\n严格 JSON 回复：\n{\"is_recommending\": 布尔值, \"message\": \"如果不推荐，请在此直接返回感性的对话内容；如果推荐，请留空\", \"queries\": [\"搜索词1\", \"搜索词2\"] (若推荐则提供3个，否则为空)}。"
            : "You are a music therapy expert. Determine if the user needs music recommendations.\n\nRespond ONLY in JSON: {\"is_recommending\": boolean, \"message\": \"warm response if NOT recommending\", \"queries\": [\"query1\", \"query2\"] (max 3 if recommending, else empty)}.";

        const fullPrompt = context ? `[User Listening: ${context}]\n${prompt}` : prompt;

        const data = await fetchChatCompletion(config.qwenModel, [
            ...messages, 
            { role: "system", content: systemPrompt }, 
            { role: "user", content: fullPrompt }
        ], 0.3);

        const rawContent = data.choices[0].message.content.trim();
        const result = extractJson(rawContent);

        logIntentCheck(prompt, result);

        if (!result.is_recommending) {
            messages.push({ role: "user", content: fullPrompt });
            messages.push({ role: "assistant", content: rawContent });

            if (ENABLE_COMPRESSION && messages.length > COMPRESSION_THRESHOLD) {
                const summary = await summarizeHistory(messages.slice(1, 9), lang);
                if (summary) messages.splice(1, 8, { role: "system", content: summary });
            }
            logHistory();
        }

        return result;
    } catch (err) {
        console.error("Mixed Phase 1 Error:", err);
        return { is_recommending: false, message: "AI process failed due to connection error.", queries: [] };
    }
}

/**
 * 第二步：结合搜索结果生成最终回复
 */
export async function finalizeQwenRecommendation(prompt, searchResultsMetadata, context = "", lang = "en") {
    try {
        const baseSystem = lang === "zh"
            ? "你是一位富有同理心的音乐疗养策展专家。你善于通过对话安抚用户，并为其推荐最合适的音乐。你现在获得了 Spotify 的真实搜索结果候选，请从中挑选 3 个最精准、最匹配用户当前背景的曲目索引进行推荐。你必须返回可见的、温馨的回复消息。\n\n请严格按以下 JSON 格式回复：\n{\"message\": \"回复用户的温馨对话文本，不要在文本里列出歌曲编号\", \"selected_indices\": [选中的曲目索引, 最多3个]}。"
            : "You are an empathetic music therapy curator. Select the top 3 best matching tracks from the Spotify candidates provided for the user. Provide a warm and helpful response message. Respond ONLY in JSON: {\"message\": \"Your warm response text\", \"selected_indices\": [selected indices from the list, max 3]}.";

        const searchContext = lang === "zh"
            ? `[搜索结果真实候选名单，索引从0开始]:\n${searchResultsMetadata}\n\n请在挑选后生成温馨的回复。`
            : `[Real Search Results candidates, index starts at 0]:\n${searchResultsMetadata}\n\nPlease finalize your warm response after selection.`;

        const fullPrompt = context ? `[User Listening: ${context}]\n${prompt}` : prompt;
        messages.push({ role: "user", content: fullPrompt });

        const data = await fetchChatCompletion(config.qwenModel, [
            ...messages, 
            { role: "system", content: baseSystem }, 
            { role: "system", content: searchContext }
        ], 0.7);

        const rawContent = data.choices[0].message.content.trim();
        const aiData = extractJson(rawContent);

        messages.push({ role: "assistant", content: rawContent });

        if (ENABLE_COMPRESSION && messages.length > COMPRESSION_THRESHOLD) {
            const toCompress = messages.slice(1, 9);
            const summary = await summarizeHistory(toCompress, lang);
            if (summary) messages.splice(1, 8, { role: "system", content: summary });
            else messages.splice(1, 2);
        }

        logHistory();
        return aiData;
    } catch (err) {
        console.error("Finalization Error:", err);
        return { message: "AI response failed to parse.", selected_indices: [] };
    }
}

/**
 * 普通非推荐回复流程
 */
export async function getQwenSimpleResponse(prompt, context = "", lang = "en") {
    try {
        const systemMsg = lang === "zh"
            ? "你是一位懂音乐的感心疗愈助手。请仅以 JSON 格式回复：{\"message\": \"对话回复内容\", \"is_recommending\": false, \"recommendations\": []}。"
            : "You are a music therapy assistant. Respond ONLY in JSON: {\"message\": \"...\", \"is_recommending\": false, \"recommendations\": []}.";

        const fullPrompt = context ? `[User Listening: ${context}]\n${prompt}` : prompt;
        messages.push({ role: "user", content: fullPrompt });

        const data = await fetchChatCompletion(config.qwenModel, [
            ...messages, 
            { role: "system", content: systemMsg }
        ]);

        const rawContent = data.choices[0].message.content.trim();
        const aiData = extractJson(rawContent);

        messages.push({ role: "assistant", content: rawContent });
        logHistory();
        return aiData;
    } catch (error) {
        console.error("Simple Response Error:", error);
        return { message: "Process failed.", is_recommending: false, recommendations: [] };
    }
}