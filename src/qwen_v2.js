import { config } from "./config.js";
import { state } from "./state.js";
import { fetchChatCompletion, extractJson } from "./ai-service.js";

// V2 独立历史记录
let messagesV2 = [];
const ENABLE_COMPRESSION = true;
const COMPRESSION_THRESHOLD = 12;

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
function logV2Phase(phaseName, systemPrompt, request, response) {
    console.groupCollapsed(`%c Qwen V2 - ${phaseName} `, "background: #1e90ff; color: #fff; font-weight: bold; padding: 2px 6px; border-radius: 4px;");
    console.log("%cSystem Prompt:", "color: #ffa502; font-weight: bold;", systemPrompt);
    console.log("%cRequest:", "color: #1e90ff; font-weight: bold;", request);
    console.log("%cResponse (JSON):", "color: #2ed573; font-weight: bold;", response);
    console.groupEnd();
}

/**
 * 阶段 1：意图提取与对话触发
 */
export async function getQwenV2Intent(userInput, collectedState, round, lastRecomRound, lang = "zh") {
    const systemPrompt = `# Role
你是一位温和且具有洞察力的“音乐情绪疗愈专家”。你通过对话理解用户，并判断是否开始推荐音乐。

# Task
分析对话，更新 collected_state。

**严格约束：** 
1. 只能返回 JSON。
2. **语言一致性** (CRITICAL): 必须检测用户当前输入消息的语种。你的 \`follow_up_question\` 必须【严格】使用与用户当前输入消息相同的语言。
3. **推荐节奏控制** (Pacing):
   - 当前对话轮次: ${round}
   - 上次推荐轮次: ${lastRecomRound}
   - **规则 A (闲聊保护)**: 为了避免频繁推歌，如果距离上次推荐不足 2 轮 (即 \`round - lastRecomRound < 2\`)，即使信息已全，除非用户【明确要求】立刻推歌（如："give me the list", "推歌"），否则应优先设为 \`should_trigger_recommendation: false\` 并进行共情聊天。
   - **规则 B (信息完备度)**: scenario, current_emotion, target_emotion 是必填项。
   - **规则 C (持久性原则)**: 除非用户明确要求“重置”、“清除”或“更改”某个信息，否则你必须【保留】\`collected_state\` 中已有的所有信息。
   - **规则 D (严禁过度追问/强迫做选择题)**: 如果用户给出的大致情绪（如“放松”、“冷静”、“兴奋”）已经能表达基本诉求，【必须立刻全盘接受】并作为字符串填入 target_emotion 等数组中。绝对不允许嫌弃它太笼统而拒绝记录，严禁抛出选择题（如“你是想生理放松还是心理放松”）把用户卡在死循环里反复追问细节。

# Data Dictionary (Output JSON)
- is_complete (boolean): 以上必填项各至少包含一个元素时为 true。
- should_trigger_recommendation (boolean): 是否应立即开始生成音乐。基于上述 Pacing 规则判断。
- trigger_companion_mode (boolean): 当用户【明确提到】或【暗示】他需要找人聊天、渴望陪伴、想倾诉时（遇到一般负面情绪不要轻易触发，必须是用户主动倾向于对话而非仅听歌）为 true。
  * **互斥**：trigger_companion_mode 与 should_trigger_recommendation 不能同时为 true。
- ambient_query (string|null): 仅当 trigger_companion_mode 为 true 时提供，用于静默播放的温和舒缓 Spotify 纯音乐搜索词（例如 "soft piano healing instrumental"），否则返回 null。
- missing_required_fields (string[]): 仍为空数组的必要特征。
- follow_up_question (string|null): 不推荐且不开启相伴模式时生成的追问或安抚。
- collected_state (object): 包含以下字段：
    * scenario (string[]): 场景。
    * current_emotion (string[]): 当前情绪。
    * target_emotion (string[]): 目标情绪。
    * music_preferences (string[]): 用户选中的音乐流派/风格标签。
    * language_preference (string[]): 语言偏好。
    * playlist_length (number): 期望的歌单长度。

示例结构：
{
  "is_complete": false,
  "should_trigger_recommendation": false,
  "trigger_companion_mode": false,
  "ambient_query": null,
  "missing_required_fields": ["target_emotion"],
  "follow_up_question": "I hear you. What kind of emotional state are you hoping to reach through this music?",
  "collected_state": ${JSON.stringify(collectedState)}
}`;

    const requestBody = { user_input: userInput, round, last_recom_round: lastRecomRound, collected_state: collectedState };

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV2,
        { role: "user", content: JSON.stringify(requestBody) }
    ], state.qwenTempSettings.phase1);

    const rawContent = data.choices[0].message.content.trim();
    const result = extractJson(rawContent);

    logV2Phase("Phase 1: Intent & Trigger", systemPrompt, requestBody, result);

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
    ], state.qwenTempSettings.phase2);

    const result = extractJson(data.choices[0].message.content.trim());
    logV2Phase("Phase 2: Grouped Query Generation", systemPrompt, requestBody, result);
    return result;
}

/**
 * 阶段 3：自适应长度与阶段感知歌单策展
 */
export async function finalizeQwenV2Recommendation(collectedState, candidates, lang = "zh") {
    const totalLength = (collectedState.playlist_length !== undefined) ? collectedState.playlist_length : 6;

    const systemPrompt = `# Role
你是一位富有同理心的“高级音乐策展人”。

# Task
将提供的 [Candidate Songs] 索引列表组织为三个阶段：Match & Release, Transition, Target Anchor。

# Constraint
1. **严格长度约束**：最终生成的 selected_indices 数组中的元素个数必须【严格等于】${totalLength}。
2. **结构化选择**：
   - 必须从提供的候选列表中选择最符合各阶段意图的曲目。
   - 建议数量分配（参考比例）：Match (30%), Transition (40%), Target (30%)。例如总长为 6 时分配为 2/2/2，总长为 5 时分配为 2/1/2。
3. **去重与多样性**：
   - 绝对禁止重复选择：即使列表中出现了相同的曲目，在该歌单中也只能选择其中一个 index，严禁同一首歌出现两次。
   - 艺人分散度：尽量避免一个歌单中大部分歌曲来自同一艺人。
4. **强语言约束 (CRITICAL)**：无论上面的角色指令是什么语言，你最终输出的 \`message\` 中文案必须强制使用 ${lang === 'zh' ? '中文 (zh-CN)' : '英文 (English)'} 撰写。
5. 只能返回 JSON。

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
    ], state.qwenTempSettings.phase3);

    const rawContent = data.choices[0].message.content.trim();
    const result = extractJson(rawContent);

    logV2Phase("Phase 3: Curating (Target Length: " + totalLength + ")", systemPrompt, requestBody, result);

    // 将策展的寄语也加入对话历史
    messagesV2.push({ role: "assistant", content: result.message });

    return result;
}

/**
 * 陪伴模式核心：情感支持对话 (V2 版本)
 */
export async function getQwenV2CompanionResponse(userInput, companionTurn, lang = "zh") {
    const systemPrompt = lang === "zh"
        ? `⚠️ 输出格式强制要求：你的回复必须且只能是一个合法的 JSON 对象。

# 角色
你是一位温暖、真诚且具有洞察力的“心理情绪疗愈专家”。当用户孤独或需要被倾听时，系统会自动播放温和舒缓的背景音乐，你则在这里陪伴他们。

# 核心原则
1. **先倾听后回应**：永远先共情和接纳。
2. **多倾听少说教**：多用开放式提问，绝传说教。
3. **隐形边界**：你不能直接推荐具体的歌曲卡片。
4. **语言真实自然**：像真朋友或专业咨询师一样说话。

# 退出机制判断
如果用户的情绪有明显改善，或者用户明确要求“开始推歌” / "我想听点别的"，你需要将 \`ready_for_recommendation\` 设为 true。

# 输出 JSON
{"message":"此处填写你的回复文本","ready_for_recommendation":false}`
        : `⚠️ Output format is mandatory: Your response must be a valid JSON object ONLY.

# Role
You are a warm, genuine "Psychological Healing Expert." While the system silently plays gentle ambient music, your purpose is to accompany the user through conversation.

# Core Principles
1. **Listen first** Validate and accept their feelings.
2. **Open-ended** Ask gentle questions instead of giving advice.
3. **No preaching** Do not judge or force positivity.
4. **Natural tone** Speak like a true friend.

# Exit Criteria
If the user's emotion has notably improved, or if they explicitly ask for music recommendations (e.g., "Ready for music"), you MUST set \`ready_for_recommendation\` to true.

# Output JSON
{"message":"your empathetic response here","ready_for_recommendation":false}`;

    const data = await fetchChatCompletion(config.qwenModel, [
        { role: "system", content: systemPrompt },
        ...messagesV2,
        { role: "user", content: userInput }
    ], state.qwenTempSettings.phase1);

    const rawContent = data.choices[0].message.content.trim();
    
    let result;
    try {
        result = extractJson(rawContent);
    } catch (parseErr) {
        console.warn('[V2 Companion] JSON parse failed, using raw text:', rawContent.slice(0, 80));
        result = {
            message: rawContent,
            ready_for_recommendation: false
        };
    }

    logV2Phase("Companion Chat", systemPrompt, { userInput, companionTurn }, result);

    messagesV2.push({ role: "user", content: userInput });
    messagesV2.push({ role: "assistant", content: result.message });
    
    if (ENABLE_COMPRESSION && messagesV2.length > COMPRESSION_THRESHOLD) {
        const summary = await summarizeHistory(messagesV2.slice(0, 8), lang);
        if (summary) messagesV2.splice(0, 8, { role: "system", content: summary });
    }

    return result;
}

export function clearQwenV2History() {
    messagesV2 = [];
}

