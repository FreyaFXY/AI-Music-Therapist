import { config } from "./config.js";

// V1 独立历史记录 (无状态基准版)
let messagesV1 = [];
const ENABLE_COMPRESSION = true;
const COMPRESSION_THRESHOLD = 12;

/**
 * 内部工具：手动实现的 Chat Completion 请求
 */
async function fetchChatCompletion(model, chatMessages, temperature = 0.7) {
    const url = config.cloudflareProxyUrl.replace(/\/$/, '') + '/chat/completions';
    const { state } = await import("./state.js");

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer Cloudflare-Managed-Secret'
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
 * 内部工具：鲁棒性 JSON 提取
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
 * 内部工具：历史记录摘要压缩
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
 * 调试日志封装
 */
function logV1Phase(phaseName, request, response) {
    console.groupCollapsed(`%c Qwen V1 - ${phaseName} `, "background: #747d8c; color: #fff; font-weight: bold; padding: 2px 6px; border-radius: 4px;");
    console.log("%cRequest:", "color: #747d8c; font-weight: bold;", request);
    console.log("%cResponse (JSON):", "color: #2ed573; font-weight: bold;", response);
    console.groupEnd();
}

/**
 * 阶段 1：纯上下文意图识别 (无状态)
 */
export async function getQwenV1Intent(userInput, lang = "zh") {
    const systemPrompt = `# Role
你是一位温和且具有洞察力的“音乐情绪疗愈专家”。你通过对话理解用户，并判断是否开始推荐音乐。

# Task
分析当前的对话上下文，决定是否应立即开始推荐音乐。

# Constraints
1. 只能返回 JSON。格式：{"should_trigger_recommendation": boolean, "follow_up_question": "..."}。
2. 如果决定推荐，follow_up_question 可以为 null 或一段暖心的过渡语。`;

    const requestBody = { user_input: userInput, history_length: messagesV1.length };

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV1,
        { role: "user", content: userInput }
    ], 0.3);

    const result = extractJson(data.choices[0].message.content.trim());
    logV1Phase("Phase 1: Pure Context Intent", requestBody, result);

    // 更新全局历史记录
    messagesV1.push({ role: "user", content: userInput });
    if (!result.should_trigger_recommendation) {
        messagesV1.push({ role: "assistant", content: result.follow_up_question || "..." });
    }

    if (ENABLE_COMPRESSION && messagesV1.length > COMPRESSION_THRESHOLD) {
        const summary = await summarizeHistory(messagesV1.slice(0, 8), lang);
        if (summary) messagesV1.splice(0, 8, { role: "system", content: summary });
    }

    return result;
}

/**
 * 阶段 2：基于上下文的阶段性搜索逻辑 (无状态)
 */
export async function getQwenV1Queries(lang = "zh") {
    const { state } = await import("./state.js");
    // 在 V1 中，由于没有 collected_state 维护长度，我们默认使用系统 state 里的值或 6
    const totalLength = state.v2CollectedState?.playlist_length || 6;

    let systemPrompt = `# Role
你是一个极度精准的音乐搜索专家。

# Task
请阅读对话历史，自行推理用户的场景、当前情绪、目标情绪以及歌单总长度预期（默认为L=${totalLength}）。
然后，为治疗的三个阶段（Match, Transition, Target）分别生成最契合的 Spotify 搜索词。

# Constraints
1. 必须返回纯 JSON。格式：{"match": [], "transition": [], "target": []}。
2. 搜索词格式必须严格遵循：“歌曲名 歌手名”。`;

    if (state.enableAiSearch) {
        systemPrompt += `\n\n**重要指令：请联网搜索。**`;
    }

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV1,
        { role: "user", content: `Based on our conversation, generate stage-aware queries for a ${totalLength}-song playlist.` }
    ], 0.3);

    const result = extractJson(data.choices[0].message.content.trim());
    logV1Phase("Phase 2: Grouped Context Query", { history_len: messagesV1.length }, result);
    return result;
}

/**
 * 阶段 3：上下文感知策展 (无状态)
 */
export async function finalizeQwenV1Recommendation(candidates, lang = "zh") {
    const { state } = await import("./state.js");
    const totalLength = state.v2CollectedState?.playlist_length || 6;

    const systemPrompt = `# Role
你是一位富有同理心的“高级音乐策展人”。

# Task
阅读对话历史并评估候选曲目 [Candidate Songs]。
根据你对用户心境的推理，将曲目组织为三段式结构。

# Constraint
1. **预估长度约束**： 请阅读对话历史，自行推理用户的歌单总长度预期（默认为L=${totalLength}）
2. **结构化选择**： 
   - 必须从提供的候选列表中选择最符合各阶段意图的曲目。
   - 建议数量分配（参考比例）：Match (30%), Transition (40%), Target (30%)。例如总长为 6 时分配为 2/2/2，总长为 5 时分配为 2/1/2。
3. 只能返回 JSON。

# Data Dictionary (Output JSON)
- message (string): 解释你为何如此排布的治愈感文案。
- playlist_plan (array): 包含 stage, selected_indices (number[])。`;

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV1,
        { role: "user", content: `Candidates:\n${candidates}\n\nPlease curate exactly ${totalLength} songs based on our history.` }
    ], 0.7);

    const result = extractJson(data.choices[0].message.content.trim());
    logV1Phase("Phase 3: Context Curation", { candidates_count: candidates.split('\n').length }, result);

    // 将策展记录存入历史
    messagesV1.push({ role: "assistant", content: result.message });

    return result;
}

export function clearQwenV1History() {
    messagesV1 = [];
}
