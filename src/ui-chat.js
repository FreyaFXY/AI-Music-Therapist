import { state, icons } from './state.js';
import { dom } from './dom.js';
import { dict } from './i18n.js';
import { searchSpotify, playTracks, queueTrack } from './api.js';
import { getDeviceId } from './player.js';
import { getQwenRecommendationQueries, finalizeQwenRecommendation } from './qwen.js';
import { getQwenV1Intent, getQwenV1Queries, finalizeQwenV1Recommendation } from './qwen_v1.js';
import { getQwenV2Intent, getQwenV2Queries, finalizeQwenV2Recommendation, getQwenV2CompanionResponse } from './qwen_v2.js';
import { renderTrackList } from './ui-player.js';

let currentMonitorEl = null;
let viewActions = {
    showGenreView: () => {},
    showScenarioView: () => {},
    showCurrentEmotionView: () => {},
    showTargetEmotionView: () => {},
    showPlaylistLengthView: () => {}
};

export function registerViewActions(actions) {
    viewActions = { ...viewActions, ...actions };
}

/**
 * 刷新当前显示的监控面板（使其与最新的 v2CollectedState 同步）
 */
export function refreshStateMonitor() {
    if (!currentMonitorEl || !currentMonitorEl.parentNode) {
        currentMonitorEl = null;
        return;
    }
    const parent = currentMonitorEl.parentNode;
    const newMonitor = renderStateMonitor(state.v2CollectedState);
    parent.replaceChild(newMonitor, currentMonitorEl);
    currentMonitorEl = newMonitor;
}

/**
 * 为初始欢迎消息添加状态监控面板
 */
export function initChatWelcomeMonitor() {
    if (state.aiVersion !== 'v2') return;
    const welcomeBubble = document.getElementById('chat-welcome-msg');
    if (welcomeBubble) {
        // 如果已经有了或者已经有别的消息在监控了，就不要给欢迎语加了
        if (welcomeBubble.querySelector('.chat-state-monitor') || currentMonitorEl) return;
        
        currentMonitorEl = renderStateMonitor(state.v2CollectedState);
        welcomeBubble.appendChild(currentMonitorEl);
        console.log("%c [UI] Welcome State Monitor Injected ", "background: #1DB954; color: #fff;");
    }
}

function renderStateMonitor(collectedState) {
    const container = document.createElement('div');
    container.className = 'chat-state-monitor';
    container.style.cssText = `
        display: flex; 
        flex-wrap: wrap; 
        gap: 6px; 
        margin-top: 10px; 
        padding-top: 8px; 
        border-top: 1px solid rgba(255,255,255,0.05);
    `;

    const d = dict[state.currentLang];
    const formatList = (list) => {
        if (!list || list.length === 0) return '-';
        const str = list.join(', ');
        return str.length > 15 ? str.substring(0, 12) + '...' : str;
    };

    const configs = [
        { key: 'scenario', label: d.monitorScenario, action: viewActions.showScenarioView },
        { key: 'current_emotion', label: d.monitorCurrentEmotion, action: viewActions.showCurrentEmotionView },
        { key: 'target_emotion', label: d.monitorTargetEmotion, action: viewActions.showTargetEmotionView },
        { key: 'playlist_length', label: d.monitorLength, action: viewActions.showPlaylistLengthView },
        { key: 'music_preferences', label: d.monitorPref, action: viewActions.showGenreView }
    ];

    const badgeList = document.createElement('div');
    badgeList.style.cssText = `display: flex; flex-wrap: wrap; gap: 6px; flex: 1;`;

    configs.forEach(cfg => {
        const badge = document.createElement('div');
        badge.className = 'state-badge';
        badge.style.cssText = `
            font-size: 10px; 
            padding: 2px 8px; 
            background: rgba(255,255,255,0.05); 
            border-radius: 4px; 
            color: var(--text-secondary); 
            cursor: pointer;
            border: 1px solid transparent;
            transition: all 0.2s;
        `;
        badge.onmouseover = () => {
            badge.style.background = 'rgba(255,255,255,0.1)';
            badge.style.borderColor = 'rgba(255,255,255,0.1)';
            badge.style.color = 'var(--text-primary)';
        };
        badge.onmouseout = () => {
            badge.style.background = 'rgba(255,255,255,0.05)';
            badge.style.borderColor = 'transparent';
            badge.style.color = 'var(--text-secondary)';
        };

        let value = collectedState[cfg.key];
        if (Array.isArray(value)) value = formatList(value);
        
        badge.innerHTML = `<span style="opacity:0.5; margin-right:4px;">${cfg.label}:</span><b>${value}</b>`;
        badge.onclick = (e) => {
            e.stopPropagation();
            if (typeof hideAiChat === 'function') hideAiChat();
            cfg.action();
        };
        badgeList.appendChild(badge);
    });

    container.appendChild(badgeList);

    // 添加“立即推歌”动作按钮
    const actionBtn = document.createElement('button');
    actionBtn.className = 'monitor-action-btn';
    const isZh = state.currentLang === 'zh';
    actionBtn.innerHTML = `${icons.sparklesIconSVG} <span>${isZh ? '立即推歌' : 'Recommend Now'}</span>`;
    actionBtn.style.cssText = `
        display: flex; align-items: center; justify-content: center; gap: 6px;
        background: var(--accent); color: black; border: none; padding: 6px;
        border-radius: 6px; font-weight: bold; font-size: 11px; cursor: pointer;
    `;
    actionBtn.onclick = (e) => {
        e.stopPropagation();
        triggerImmediateRecommendation();
    };
    container.appendChild(actionBtn);

    return container;
}

export function addChatMessage(text, isUser = false, tracks = []) {
    if (!dom.chatMessages) return;
    const row = document.createElement('div');
    row.className = `chat-row ${isUser ? 'user' : 'ai'}`;

    const avatar = document.createElement('div');
    avatar.className = 'chat-avatar';
    if (isUser) {
        avatar.innerHTML = icons.userIconSVG;
    } else {
        avatar.innerHTML = icons.robotIconSVG;
    }

    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${isUser ? 'user' : 'ai'}`;

    const textNode = document.createElement('div');
    textNode.textContent = text;
    bubble.appendChild(textNode);

    if (tracks && tracks.length > 0) {
        const trackList = document.createElement('div');
        trackList.className = 'ai-recom-list';
        trackList.style.marginTop = '12px';
        trackList.style.display = 'flex';
        trackList.style.flexDirection = 'column';
        trackList.style.gap = '8px';

        tracks.forEach(track => {
            const card = document.createElement('div');
            card.className = 'mini-track-card';
            card.style.display = 'flex';
            card.style.alignItems = 'center';
            card.style.gap = '8px';
            card.style.padding = '6px 10px';
            card.style.background = 'rgba(255, 255, 255, 0.05)';
            card.style.borderRadius = '12px';
            card.style.border = '1px solid rgba(255, 255, 255, 0.1)';
            card.style.marginBottom = '4px';

            const img = document.createElement('img');
            img.src = track.album?.images?.[0]?.url || '';
            img.style.width = '32px';
            img.style.height = '32px';
            img.style.borderRadius = '6px';
            img.style.objectFit = 'cover';

            const info = document.createElement('div');
            info.style.flex = '1';
            info.style.overflow = 'hidden';
            info.innerHTML = `
                <div style="font-size:12px; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--text-primary);">${track.name}</div>
                <div style="font-size:10px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${track.artists.map(a => a.name).join(', ')}</div>
            `;

            const actions = document.createElement('div');
            actions.style.display = 'flex';
            actions.style.gap = '6px';

            // 现在播放
            const playNowBtn = document.createElement('button');
            playNowBtn.className = 'mini-action-btn';
            playNowBtn.title = state.currentLang === 'zh' ? '加入列表开头并立即播放' : 'Play now (Add to top)';
            playNowBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="var(--accent)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"></path></svg>`;
            playNowBtn.style.cssText = `background:none; border:none; cursor:pointer; padding:4px; display:flex; align-items:center; transition:transform 0.2s;`;

            playNowBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (getDeviceId()) {
                    const trackWithId = { ...track, localId: Date.now() + Math.random() };
                    state.recentTracks.unshift(trackWithId);
                    renderTrackList();

                    const allUris = state.recentTracks.map(t => t.uri);
                    await playTracks(allUris, getDeviceId());
                    state.currentPlayingUri = track.uri;
                }
            });

            // 稍后播放
            const playLaterBtn = document.createElement('button');
            playLaterBtn.className = 'mini-action-btn';
            playLaterBtn.title = state.currentLang === 'zh' ? '加入列表末尾' : 'Play later (Add to bottom)';
            playLaterBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="var(--text-secondary)"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>`;
            playLaterBtn.style.cssText = `background:none; border:none; cursor:pointer; padding:4px; display:flex; align-items:center; transition:transform 0.2s;`;

            playLaterBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const trackWithId = { ...track, localId: Date.now() + Math.random() };
                state.recentTracks.push(trackWithId);
                renderTrackList();
                await queueTrack(track.uri, getDeviceId());
                playLaterBtn.style.color = 'var(--accent)';
                playLaterBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="var(--accent)"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            });

            actions.appendChild(playNowBtn);
            actions.appendChild(playLaterBtn);
            card.appendChild(img);
            card.appendChild(info);
            card.appendChild(actions);
            trackList.appendChild(card);
        });
        bubble.appendChild(trackList);

        // V1/V2 通用：全选并替换播放列表按钮 (V0 除外)
        if (state.aiVersion !== 'v0') {
            const replaceBtn = document.createElement('button');
            replaceBtn.id = 'chat-replace-all-btn';
            replaceBtn.className = 'btn primary small';
            replaceBtn.style.width = '100%';
            replaceBtn.style.marginTop = '12px';
            replaceBtn.style.borderRadius = '8px';
            replaceBtn.textContent = state.currentLang === 'zh' ? '全选并替换播放列表' : 'Select All & Replace Playlist';
            
            replaceBtn.addEventListener('click', async () => {
                if (tracks.length === 0) return;
                
                // 替换列表
                state.recentTracks = tracks.map(t => ({
                    ...t,
                    localId: Date.now() + Math.random()
                }));
                renderTrackList();
                
                // 播放第一首
                if (getDeviceId()) {
                    await playTracks(state.recentTracks.map(t => t.uri), getDeviceId());
                    state.currentPlayingUri = state.recentTracks[0].uri;
                }
                
                replaceBtn.textContent = state.currentLang === 'zh' ? '已替换并播放' : 'Replaced & Playing';
                replaceBtn.disabled = true;
                replaceBtn.style.opacity = '0.7';
            });
            bubble.appendChild(replaceBtn);
        }
    }
    
    // 添加状态监控组件 (仅 V2 模式下的 AI 回复)
    if (!isUser && state.aiVersion === 'v2') {
        // 保证全局只有一个最新的监控面板
        if (currentMonitorEl && currentMonitorEl.parentNode) {
            currentMonitorEl.remove();
        }
        currentMonitorEl = renderStateMonitor(state.v2CollectedState);
        bubble.appendChild(currentMonitorEl);
    }

    row.appendChild(avatar);
    row.appendChild(bubble);
    dom.chatMessages.appendChild(row);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

/**
 * 强制触发立即推歌流程 (跳过 Phase 1)
 */
async function triggerImmediateRecommendation() {
    const workflowMode = 'v2';
    const isZh = state.currentLang === 'zh';
    
    // 显示加载状态
    const thinkingId = 'thinking-force-' + Date.now();
    const thinkingRow = document.createElement('div');
    thinkingRow.id = thinkingId;
    thinkingRow.className = 'chat-row ai';
    const indicatorText = isZh ? '正在为您火速生成歌单...' : 'Accelerating playlist generation...';
    
    thinkingRow.innerHTML = `
        <div class="chat-avatar">${icons.robotIconSVG}</div>
        <div class="chat-bubble ai">${indicatorText} <small style="opacity: 0.5; font-size: 10px;">[FORCE]</small></div>
    `;
    dom.chatMessages.appendChild(thinkingRow);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;

    try {
        let finalMessage = "";
        let finalTracks = [];

        // 阶段 2: 分阶段生成搜索词
        const queryResp = await getQwenV2Queries(state.v2CollectedState, state.currentLang);
        
        // 并行处理搜索 (代码复用逻辑)
        const stages = ['match', 'transition', 'target'];
        const stageResults = await Promise.all(stages.map(async (stage) => {
            const queries = queryResp[stage] || [];
            const searchPromises = queries.map(async (q) => {
                const data = await searchSpotify(q, 'track', state.userCountry);
                return (data?.tracks?.items?.slice(0, 3) || []).map(track => ({ ...track, v2Stage: stage }));
            });
            const results = await Promise.all(searchPromises);
            return results.flat();
        }));

        const rawCandidates = stageResults.flat();
        const seenUris = new Set();
        const allCandidates = [];
        rawCandidates.forEach(t => {
            if (!seenUris.has(t.uri)) {
                seenUris.add(t.uri);
                allCandidates.push(t);
            }
        });

        if (allCandidates.length > 0) {
            const metadata = allCandidates.map((t, i) => `[${i}] [${t.v2Stage.toUpperCase()}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`).join('\n');
            const curateResp = await finalizeQwenV2Recommendation(state.v2CollectedState, metadata, state.currentLang);
            finalMessage = curateResp.message;
            finalTracks = curateResp.playlist_plan.map(p => p.selected_indices).flat().map(idx => allCandidates[idx]).filter(t => !!t);
            
            // 成功推歌后更新最后轮次
            state.v2LastRecomRound = state.v2Round;
        } else {
            finalMessage = isZh ? "没能找到合适的曲目，请试着微调一下设置。" : "Couldn't find any matches, try adjusting the settings.";
        }

        const indicator = document.getElementById(thinkingId);
        if (indicator) indicator.remove();
        addChatMessage(finalMessage, false, finalTracks);
    } catch (err) {
        console.error("Force recommendation error:", err);
        const indicator = document.getElementById(thinkingId);
        if (indicator) indicator.remove();
        addChatMessage(isZh ? "抱歉，生成过程中遇到了困难。" : "Sorry, I hit a snag while generating.", false);
    }
}

export const handleChatSend = async () => {
    if (!dom.chatInput) return;
    const text = dom.chatInput.value.trim();
    if (!text) return;

    addChatMessage(text, true);
    dom.chatInput.value = '';

    const workflowMode = state.aiVersion;
    console.info(`[Chat] Starting orchestration. Version: ${workflowMode}, round: ${state.v2Round}`);

    const thinkingId = 'thinking-' + Date.now();
    const thinkingRow = document.createElement('div');
    thinkingRow.id = thinkingId;
    thinkingRow.className = 'chat-row ai';
    const isZh = state.currentLang === 'zh';
    const indicatorText = isZh ? '正在思考...' : 'Thinking...';
    const modeTag = `[${workflowMode.toUpperCase()}]`;
    
    thinkingRow.innerHTML = `
        <div class="chat-avatar">${icons.robotIconSVG}</div>
        <div class="chat-bubble ai">${indicatorText} <small style="opacity: 0.5; font-size: 10px;">${modeTag}</small></div>
    `;

    dom.chatMessages.appendChild(thinkingRow);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;

    const context = state.currentPlayingUri ? `${dom.nowPlayingTitle.textContent} - ${dom.nowPlayingArtist.textContent}` : "";

    try {
        let finalMessage = "";
        let finalTracks = [];

        if (state.aiVersion === 'v2') {
            // --- Qwen V2 陪伴模式拦截 ---
            if (state.v2CompanionMode) {
                state.v2CompanionTurn++;
                
                // 请求心理专家进行陪伴回复
                const companionResp = await getQwenV2CompanionResponse(text, state.v2CompanionTurn, state.currentLang);
                
                if (companionResp.ready_for_recommendation) {
                    // 解除相伴模式，回归正常推歌流程
                    state.v2CompanionMode = false;
                    state.v2CompanionTurn = 0;
                    finalMessage = state.currentLang === 'zh' ? "看来你的心情平复了一些。为你挑选几首合适的音乐吧！" : "Looks like you are feeling a bit better. Let's find some music for you!";
                    
                    // 模拟触发推歌指令，为了方便我们可以立刻在下一轮引导用户，
                    // 但为了无缝体验，我们手动触发一次完全的 Phase 2
                    
                    // [注意] 为了不让本次请求过于复杂，直接在这里复用阶段2/3逻辑
                    const queryResp = await getQwenV2Queries(state.v2CollectedState, state.currentLang);
                    const stages = ['match', 'transition', 'target'];
                    const stageResults = await Promise.all(stages.map(async (stage) => {
                        const queries = queryResp[stage] || [];
                        const searchPromises = queries.map(async (q) => {
                            const data = await searchSpotify(q, 'track', state.userCountry);
                            return (data?.tracks?.items?.slice(0, 3) || []).map(track => ({ ...track, v2Stage: stage }));
                        });
                        const results = await Promise.all(searchPromises);
                        return results.flat();
                    }));

                    const rawCandidates = stageResults.flat();
                    const seenUris = new Set();
                    const allCandidates = [];
                    rawCandidates.forEach(t => {
                        if (!seenUris.has(t.uri)) {
                            seenUris.add(t.uri);
                            allCandidates.push(t);
                        }
                    });

                    if (allCandidates.length > 0) {
                        const metadata = allCandidates.map((t, i) => `[${i}] [${t.v2Stage.toUpperCase()}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`).join('\n');
                        const curateResp = await finalizeQwenV2Recommendation(state.v2CollectedState, metadata, state.currentLang);
                        finalMessage = companionResp.message + "\n\n" + curateResp.message;
                        finalTracks = curateResp.playlist_plan.map(p => p.selected_indices).flat().map(idx => allCandidates[idx]).filter(t => !!t);
                        state.v2LastRecomRound = state.v2Round;
                    } else {
                        finalMessage = companionResp.message + "\n\n" + (state.currentLang === 'zh' ? "但我没能找到合适的曲目。" : "But I couldn't find any matches.");
                    }
                } else {
                    // 继续陪伴模式
                    finalMessage = companionResp.message;
                }
            } else {
                // --- Qwen V2 正常流程 ---
                
                // 初始化/同步 collected_state 的环境信息
                if (state.v2CollectedState.music_preferences.length === 0 && state.userTags.length > 0) {
                    state.v2CollectedState.music_preferences = [...state.userTags];
                }
                if (state.v2CollectedState.language_preference.length === 0) {
                    state.v2CollectedState.language_preference = [state.currentLang, "English"];
                }

                // 阶段 1: 意图
                const intentResp = await getQwenV2Intent(text, state.v2CollectedState, state.v2Round, state.v2LastRecomRound, state.currentLang);
                
                // 智能合并：仅在 AI 返回有效新值时更新，防止已有字段被清空
                if (intentResp.collected_state) {
                    for (const key in intentResp.collected_state) {
                        const newVal = intentResp.collected_state[key];
                        if (Array.isArray(newVal)) {
                            if (newVal.length > 0) state.v2CollectedState[key] = newVal;
                        } else if (newVal !== undefined && newVal !== null && newVal !== "") {
                            state.v2CollectedState[key] = newVal;
                        }
                    }
                }
                state.v2Round++;

                // 检测是否触发陪伴模式
                if (intentResp.trigger_companion_mode) {
                    state.v2CompanionMode = true;
                    state.v2CompanionTurn = 1;
                    // 自动播放环境背景音，替换播放列表但不显示聊天卡片
                    if (intentResp.ambient_query && getDeviceId()) {
                        try {
                            const data = await searchSpotify(intentResp.ambient_query, 'track', state.userCountry);
                            if (data?.tracks?.items) {
                                // 1. 去重（防止同一首歌出现多次）
                                const uniqueTracks = [];
                                const seenNames = new Set();
                                for (const t of data.tracks.items) {
                                    if (!seenNames.has(t.name)) {
                                        seenNames.add(t.name);
                                        uniqueTracks.push(t);
                                    }
                                }
                                
                                // 2. 取前 10 首并赋予内部 ID
                                const top10 = uniqueTracks.slice(0, 10).map(t => ({
                                    ...t, 
                                    localId: Date.now() + Math.random(), 
                                    v2Stage: 'ambient'
                                }));

                                if (top10.length > 0) {
                                    // 3. 替换播放列表引擎
                                    state.recentTracks = top10;
                                    
                                    // 4. 下达播放指令
                                    const allUris = top10.map(t => t.uri);
                                    await playTracks(allUris, getDeviceId());
                                    state.currentPlayingUri = top10[0].uri;
                                    
                                    // 5. 更新底部播放器 UI
                                    renderTrackList();
                                    if (dom.nowPlayingTitle) dom.nowPlayingTitle.textContent = top10[0].name;
                                    if (dom.nowPlayingArtist) dom.nowPlayingArtist.textContent = top10[0].artists.map(a => a.name).join(', ');
                                    if (dom.nowPlayingArt && top10[0].album?.images?.[0]) dom.nowPlayingArt.src = top10[0].album.images[0].url;
                                    
                                    console.log('[V2 Companion] Silently replaced playlist with 10 unique ambient tracks.');
                                }
                            }
                        } catch(e) {
                            console.error('[V2 Companion] Ambient search/play failed', e);
                        }
                    }
                    
                    // 请求第一句心理专家的慰问
                    const companionResp = await getQwenV2CompanionResponse(text, state.v2CompanionTurn, state.currentLang);
                    finalMessage = companionResp.message;
                    finalTracks = []; // 【关键】置空 finalTracks，拦截聊天气泡里的推歌 UI 卡片渲染

                } else if (intentResp.should_trigger_recommendation) {
                    // 阶段 2: 分阶段生成搜索词
                const queryResp = await getQwenV2Queries(state.v2CollectedState, state.currentLang);
                
                // 并行处理三个阶段的搜索 (match, transition, target)
                const stages = ['match', 'transition', 'target'];
                const stageResults = await Promise.all(stages.map(async (stage) => {
                    const queries = queryResp[stage] || [];
                    const searchPromises = queries.map(async (q) => {
                        const data = await searchSpotify(q, 'track', state.userCountry);
                        console.groupCollapsed(`%c Spotify API Raw Result [${stage.toUpperCase()}] : "${q}" `, "background: #1db954; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
                        console.log("Full Search Object:", data);
                        console.groupEnd();
                        // 每条查询取前 3 首
                        return (data?.tracks?.items?.slice(0, 3) || []).map(track => ({ ...track, v2Stage: stage }));
                    });
                    const results = await Promise.all(searchPromises);
                    return results.flat();
                }));

                // 展平所有候选，并进行 URI 去重
                const rawCandidates = stageResults.flat();
                const seenUris = new Set();
                const allCandidates = [];
                rawCandidates.forEach(t => {
                    if (!seenUris.has(t.uri)) {
                        seenUris.add(t.uri);
                        allCandidates.push(t);
                    }
                });
                
                if (allCandidates.length > 0) {
                    const metadata = allCandidates.map((t, i) => {
                        const stageLabel = t.v2Stage.toUpperCase();
                        return `[${i}] [${stageLabel}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`;
                    }).join('\n');

                    // 阶段 3: 策展 (传入带标签的元数据)
                    const curateResp = await finalizeQwenV2Recommendation(state.v2CollectedState, metadata, state.currentLang);
                    finalMessage = curateResp.message;
                    finalTracks = curateResp.playlist_plan
                        .map(p => p.selected_indices)
                        .flat()
                        .map(idx => allCandidates[idx])
                        .filter(t => !!t);
                    
                    // 更新上一次推荐的轮次
                    state.v2LastRecomRound = state.v2Round;
                    
                    // 额外安全校验：如果 AI 抽风返回的长度不对，这里记录一下
                    console.log(`%c [Curation] Predicted Length: ${state.v2CollectedState.playlist_length}, Actual Selection: ${finalTracks.length} `, "background: #ff4757; color: #fff;");
                } else {
                    finalMessage = (state.currentLang === 'zh' ? "我试着找了些歌，但没能匹配到合适的。或许我们可以再聊聊你的偏好？" : "I tried searching for music but couldn't find a match. Maybe we can talk more about your preferences?");
                }
            } else {
                finalMessage = intentResp.follow_up_question;
            }
        }
        } else if (state.aiVersion === 'v1') {
            // --- Qwen V1 流程 (无状态，纯上下文驱动) ---
            
            // 阶段 1: 意图 (完全不依赖 state.v2CollectedState)
            const intentResp = await getQwenV1Intent(text, state.currentLang);

            if (intentResp.should_trigger_recommendation) {
                // 阶段 2: 搜索词 (由 AI 结合历史自行推理场景和情绪)
                const queryResp = await getQwenV1Queries(state.currentLang);
                
                // 并行处理搜索逻辑
                const stages = ['match', 'transition', 'target'];
                const stageResults = await Promise.all(stages.map(async (stage) => {
                    const queries = queryResp[stage] || [];
                    const searchPromises = queries.map(async (q) => {
                        const data = await searchSpotify(q, 'track', state.userCountry);
                        console.groupCollapsed(`%c [V1] Spotify API Raw Result [${stage.toUpperCase()}] : "${q}" `, "background: #747d8c; color: #fff; font-weight: bold; border-radius: 4px; padding: 2px 6px;");
                        console.log("Full Search Object:", data);
                        console.groupEnd();
                        // 为 V1 候选打标
                        return (data?.tracks?.items?.slice(0, 3) || []).map(track => ({ ...track, v1Stage: stage }));
                    });
                    const results = await Promise.all(searchPromises);
                    return results.flat();
                }));

                // 展平所有候选，并进行 URI 去重
                const rawCandidates = stageResults.flat();
                const seenUris = new Set();
                const allCandidates = [];
                rawCandidates.forEach(t => {
                    if (!seenUris.has(t.uri)) {
                        seenUris.add(t.uri);
                        allCandidates.push(t);
                    }
                });
                
                if (allCandidates.length > 0) {
                    const metadata = allCandidates.map((t, i) => {
                        const stageLabel = t.v1Stage.toUpperCase();
                        return `[${i}] [${stageLabel}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`;
                    }).join('\n');

                    // 阶段 3: 策展 (AI 需通过历史上下文感知该选哪些曲目)
                    const curateResp = await finalizeQwenV1Recommendation(metadata, state.currentLang);
                    finalMessage = curateResp.message;
                    finalTracks = curateResp.playlist_plan
                        .map(p => p.selected_indices)
                        .flat()
                        .map(idx => allCandidates[idx])
                        .filter(t => !!t);
                } else {
                    finalMessage = (state.currentLang === 'zh' ? "我试着找了些歌，但没能匹配到合适的线索。" : "I tried searching for music but couldn't find a match in the air.");
                }
            } else {
                finalMessage = intentResp.follow_up_question;
            }
        } else {
            // --- Qwen V0 流程 (经典原始版) ---
            const step1 = await getQwenRecommendationQueries(text, context, state.currentLang);
            if (step1.is_recommending && step1.queries && step1.queries.length > 0) {
                const searchPromises = step1.queries.map(async (query) => {
                    const data = await searchSpotify(query, 'track', state.userCountry);
                    console.groupCollapsed(`%c [V0] Spotify API Raw Result : "${query}" `, "background: #7d5fff; color: #fff; border-radius: 4px; padding: 2px 6px;");
                    console.groupEnd();
                    return data?.tracks?.items?.slice(0, 4) || [];
                });
                const results = await Promise.all(searchPromises);
                const allCandidates = results.flat();

                if (allCandidates.length > 0) {
                    const metadata = allCandidates.map((t, i) => `[${i}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`).join('\n');
                    const finalAiData = await finalizeQwenRecommendation(text, metadata, context, state.currentLang);
                    finalMessage = finalAiData.message;
                    if (finalAiData.selected_indices) {
                        finalTracks = finalAiData.selected_indices.map(idx => allCandidates[idx]).filter(track => !!track);
                    }
                } else {
                    finalMessage = step1.message || (state.currentLang === 'zh' ? "没找到合适的旋律。" : "No matching melodies found.");
                }
            } else {
                finalMessage = step1.message;
            }
        }

        // 无论何种版本，递增对话轮次
        state.v2Round++;

        const indicator = document.getElementById(thinkingId);
        if (indicator) indicator.remove();
        addChatMessage(finalMessage, false, finalTracks);
    } catch (err) {
        console.error("AI Orchestration error:", err);
        const indicator = document.getElementById(thinkingId);
        if (indicator) indicator.remove();
        addChatMessage(state.currentLang === 'zh' ? "抱歉，出错了。" : "Sorry, something went wrong.", false);
    }
};

export function hideAiChat() {
    if (dom.aiChatView) dom.aiChatView.classList.add('hidden');
    if (dom.appPanel) dom.appPanel.classList.remove('ai-active');
    if (dom.playerView) {
        dom.playerView.style.opacity = '1';
        dom.playerView.style.pointerEvents = 'auto';
    }
}

export function showAiChat() {
    // 如果是第一次打开且没有监控面板，尝试注入欢迎语面板
    if (!currentMonitorEl) {
        initChatWelcomeMonitor();
    }
    
    // 强制刷新面板数据，防止手动微调后 UI 未同步
    refreshStateMonitor();
    if (dom.appPanel) {
        dom.appPanel.classList.remove('show-playlist');
        dom.appPanel.classList.add('ai-active');
    }
    if (dom.togglePlaylistBtn) dom.togglePlaylistBtn.classList.remove('active');
    if (dom.aiChatView) dom.aiChatView.classList.remove('hidden');
    if (dom.playerView) {
        dom.playerView.style.opacity = '0';
        dom.playerView.style.pointerEvents = 'none';
    }
    if (dom.chatInput) dom.chatInput.focus();
}
