import { config } from "./config.js";

// 会话配置
const ENABLE_COMPRESSION = true;
const COMPRESSION_THRESHOLD = 15;
const DEBUG_MESSAGES = true;

// 会话历史记录缓存 (V1 流程使用)
let messages = [];

/**
 * 核心：手动实现的 Chat Completion 请求
 */
export async function fetchChatCompletion(model, chatMessages, temperature = 0.7) {
    const url = config.cloudflareProxyUrl.replace(/\/$/, '') + '/chat/completions';

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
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
 * 控制台聊天记录可视化辅助函数
 */
function logHistory() {
    if (!DEBUG_MESSAGES) return;
    console.groupCollapsed("%c AI Chat Context Browser (V0) ", "background: #7d5fff; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
    messages.forEach((msg, idx) => {
        console.log(`%c[${idx}] ${msg.role.toUpperCase()}:`, "color: #1e90ff; font-weight: bold;", msg.content);
    });
    console.groupEnd();
}

/**
 * 可视化：意图探测阶段
 */
function logIntentCheck(prompt, qwenResult) {
    if (!DEBUG_MESSAGES) return;
    console.groupCollapsed("%c AI Intent Discovery (V0) ", "background: #1e90ff; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
    console.log("%cUser Prompt:", "color: #1e90ff; font-weight: bold;", prompt);
    console.log("%cQwen Result:", "color: #2ed573; font-weight: bold;", qwenResult);
    console.groupEnd();
}

/**
 * 重置 V1 聊天历史
 */
export function clearQwenHistory() {
    messages = [];
}

/**
 * 鲁棒性 JSON 提取辅助函数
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

/**
 * 后台摘要压缩工具函数
 */
export async function summarizeHistory(messagesToSummarize, lang) {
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
 * 第一步 (V1)：意图识别与关键词提取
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
        console.error("V1 Phase 1 Error:", err);
        return { is_recommending: false, message: "AI process failed.", queries: [] };
    }
}

/**
 * 第二步 (V1)：结合搜索结果生成最终回复
 */
export async function finalizeQwenRecommendation(prompt, searchResultsMetadata, context = "", lang = "en") {
    try {
        const baseSystem = lang === "zh"
            ? "你是一位富有同理心的音乐疗养策展专家。请挑选 3 个曲目索引并返回温馨的回复。\n\n严格回复 JSON：{\"message\": \"对话文本\", \"selected_indices\": [索引]}。"
            : "You are an empathetic music therapy curator. Select the top 3 tracks. Respond ONLY in JSON: {\"message\": \"Your warm response text\", \"selected_indices\": [selected indices, max 3]}.";

        const searchContext = `[Search Results Candidates]:\n${searchResultsMetadata}`;
        messages.push({ role: "user", content: prompt });

        const data = await fetchChatCompletion(config.qwenModel, [
            ...messages,
            { role: "system", content: baseSystem },
            { role: "system", content: searchContext }
        ], 0.7);

        const rawContent = data.choices[0].message.content.trim();
        const aiData = extractJson(rawContent);

        messages.push({ role: "assistant", content: rawContent });

        if (ENABLE_COMPRESSION && messages.length > COMPRESSION_THRESHOLD) {
            const summary = await summarizeHistory(messages.slice(1, 9), lang);
            if (summary) messages.splice(1, 8, { role: "system", content: summary });
        }

        logHistory();
        return aiData;
    } catch (err) {
        console.error("V1 Finalization Error:", err);
        return { message: "AI response failed to parse.", selected_indices: [] };
    }
}