import { config } from "./config.js";

// V2 独立历史记录
let messagesV2 = [];
const ENABLE_COMPRESSION = true;
const COMPRESSION_THRESHOLD = 12;

/**
 * 内部工具：手动实现的 Chat Completion 请求
 * 独立维护，确保 V2 流程不依赖 qwen.js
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
function logV2Phase(phaseName, request, response) {
    console.groupCollapsed(`%c Qwen V2 - ${phaseName} `, "background: #1e90ff; color: #fff; font-weight: bold; padding: 2px 6px; border-radius: 4px;");
    console.log("%cRequest:", "color: #1e90ff; font-weight: bold;", request);
    console.log("%cResponse (JSON):", "color: #2ed573; font-weight: bold;", response);
    console.groupEnd();
}

/**
 * 阶段 1：意图提取与对话触发
 */
export async function getQwenV2Intent(userInput, collectedState, round, lang = "zh") {
    const systemPrompt = `# Role
你是一位温和且具有洞察力的“音乐情绪疗愈专家”。你通过对话理解用户，并判断是否开始推荐音乐。

# Task
分析对话，更新 collected_state。

# Data Dictionary (Output JSON)
- is_complete (boolean): scenario, current_emotion, target_emotion 均有明确值时为 true。
- should_trigger_recommendation (boolean): 是否应立即开始生成音乐。即使信息不全，若需求急迫也应设为 true。
- missing_required_fields (string[]): 缺失的必要特征(scenario, current_emotion, target_emotion)。
- follow_up_question (string|null): 不推荐时生成的追问或安抚。
- collected_state (object): 包含场景、情绪、偏好等字段。

**严格约束：** 只能返回 JSON。
示例结构：
{
  "is_complete": false,
  "should_trigger_recommendation": false,
  "missing_required_fields": ["target_emotion"],
  "follow_up_question": "你能具体说说想达到什么状态吗？",
  "collected_state": ${JSON.stringify(collectedState)}
}`;

    const requestBody = { user_input: userInput, round, collected_state: collectedState };

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV2,
        { role: "user", content: JSON.stringify(requestBody) }
    ], 0.3);

    const rawContent = data.choices[0].message.content.trim();
    const result = extractJson(rawContent);

    logV2Phase("Phase 1: Intent & Trigger", requestBody, result);

    // 更新全局历史记录
    messagesV2.push({ role: "user", content: userInput });
    // 如果不触发推荐，则把 AI 对话也存入历史
    if (!result.should_trigger_recommendation) {
        messagesV2.push({ role: "assistant", content: result.follow_up_question || "..." });
    }

    // 自动压缩历史
    if (ENABLE_COMPRESSION && messagesV2.length > COMPRESSION_THRESHOLD) {
        const summary = await summarizeHistory(messagesV2.slice(0, 8), lang);
        if (summary) messagesV2.splice(0, 8, { role: "system", content: summary });
    }

    return result;
}

/**
 * 阶段 2：阶段性搜索关键词生成
 */
export async function getQwenV2Queries(collectedState, lang = "zh") {
    const { state } = await import("./state.js");
    const totalLength = collectedState.playlist_length || 6;

    let systemPrompt = `# Role
你是一个极度精准的音乐搜索专家。

# Task
根据 collected_state 和预期的歌单总长度 L=${totalLength}，为治疗的三个阶段分别生成最契合的 Spotify 搜索词。

# Stages Description
1. Match & Release: 与用户当前负面情绪共鸣，释放压力。
2. Transition: 情绪过渡，引入中性或微妙的积极感。
3. Target Anchor: 达到目标情绪，锁定积极状态。

# Constraints
1. 必须返回纯 JSON。格式：{"match": [], "transition": [], "target": []}。
2. 搜索词格式必须严格遵循：“歌曲名 歌手名”。
3. 数量建议：每个阶段生成的具体歌曲建议应能覆盖其预计分配的曲目（L/3 左右），并略有盈余以供筛选。`;

    if (state.enableAiSearch) {
        systemPrompt += `\n\n**重要指令：请联网搜索。**`;
    }

    const requestBody = { collected_state: collectedState };

    const data = await fetchChatCompletion(config.qwenModel, [
        ...messagesV2,
        { role: "system", content: systemPrompt },
        { role: "user", content: `Total length is ${totalLength}. Generate specific track queries per stage.` }
    ], 0.3);

    const result = extractJson(data.choices[0].message.content.trim());
    logV2Phase("Phase 2: Grouped Query Generation", requestBody, result);
    return result;
}

/**
 * 阶段 3：自适应长度与阶段感知歌单策展
 */
export async function finalizeQwenV2Recommendation(collectedState, candidates, lang = "zh") {
    const totalLength = collectedState.playlist_length || 6;

    const systemPrompt = `# Role
你是一位富有同理心的“高级音乐策展人”。

# Task
将提供的 [Candidate Songs] 索引列表组织为三个阶段：Match & Release, Transition, Target Anchor。

# Constraint
1. **严格长度约束**：最终生成的 selected_indices 数组中的元素个数必须【严格等于】${totalLength}。
2. **结构化选择**：
   - 必须从提供的候选列表中选择最符合各阶段意图的曲目。
   - 建议数量分配（参考比例）：Match (30%), Transition (40%), Target (30%)。例如总长为 6 时分配为 2/2/2，总长为 5 时分配为 2/1/2。
3. 只能返回 JSON。

# Data Dictionary (Output JSON)
- message (string): 解释你为何如此排布的治愈感文案。
- playlist_plan (array): 包含 stage, purpose, selected_indices (number[])。`;

    const requestBody = {
        collected_state: collectedState,
        playlist_length: totalLength,
        candidates: candidates
    };

    const data = await fetchChatCompletion(config.qwenModel, [
        ...messagesV2,
        { role: "system", content: systemPrompt },
        { role: "user", content: `Total length required: ${totalLength}. Candidates:\n${candidates}\n\nPlease curate exactly ${totalLength} songs.` }
    ], 0.7);

    const rawContent = data.choices[0].message.content.trim();
    const result = extractJson(rawContent);

    logV2Phase("Phase 3: Curating (Target Length: " + totalLength + ")", requestBody, result);

    // 将策展的寄语也加入对话历史
    messagesV2.push({ role: "assistant", content: result.message });

    return result;
}

export function clearQwenV2History() {
    messagesV2 = [];
}
