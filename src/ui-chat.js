import { state, icons } from './state.js';
import { dom } from './dom.js';
import { dict } from './i18n.js';
import { searchSpotify, playTracks, queueTrack } from './api.js';
import { getDeviceId } from './player.js';
import { getQwenRecommendationQueries, finalizeQwenRecommendation } from './qwen.js';
import { renderTrackList } from './ui-player.js';

export function addChatMessage(text, isUser = false, tracks = []) {
    if (!dom.chatMessages) return;
    const row = document.createElement('div');
    row.className = `chat-row ${isUser ? 'user' : 'ai'}`;

    const avatar = document.createElement('div');
    avatar.className = 'chat-avatar';
    if (isUser) {
        avatar.innerHTML = `<img src="${state.currentUserAvatarUrl}" style="width:100%; height:100%; object-fit:cover;">`;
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
    }

    row.appendChild(avatar);
    row.appendChild(bubble);
    dom.chatMessages.appendChild(row);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

export const handleChatSend = async () => {
    if (!dom.chatInput) return;
    const text = dom.chatInput.value.trim();
    if (!text) return;

    addChatMessage(text, true);
    dom.chatInput.value = '';

    const thinkingId = 'thinking-' + Date.now();
    const thinkingRow = document.createElement('div');
    thinkingRow.id = thinkingId;
    thinkingRow.className = 'chat-row ai';
    thinkingRow.innerHTML = `
        <div class="chat-avatar">${icons.robotIconSVG}</div>
        <div class="chat-bubble ai">${state.currentLang === 'zh' ? '正在思考...' : 'Thinking...'}</div>
    `;

    dom.chatMessages.appendChild(thinkingRow);
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;

    const context = state.currentPlayingUri ? `${dom.nowPlayingTitle.textContent} - ${dom.nowPlayingArtist.textContent}` : "";

    try {
        const step1 = await getQwenRecommendationQueries(text, context, state.currentLang);
        let finalMessage = "";
        let finalTracks = [];

        if (step1.is_recommending && step1.queries && step1.queries.length > 0) {
            const searchPromises = step1.queries.map(async (query) => {
                try {
                    const data = await searchSpotify(query, 'track', state.userCountry);
                    return data?.tracks?.items?.slice(0, 4) || [];
                } catch (err) {
                    console.error("Discovery failed:", query, err);
                    return [];
                }
            });
            
            const results = await Promise.all(searchPromises);
            const allCandidates = results.flat();

            if (allCandidates.length > 0) {
                const metadata = allCandidates.map((t, i) => `[${i}] ${t.name} - ${t.artists.map(a => a.name).join(', ')}`).join('\n');
                const finalAiData = await finalizeQwenRecommendation(text, metadata, context, state.currentLang);
                
                finalMessage = finalAiData.message;
                if (finalAiData.selected_indices) {
                    finalTracks = finalAiData.selected_indices
                        .map(idx => allCandidates[idx])
                        .filter(track => !!track);
                }
            } else {
                finalMessage = step1.message || (state.currentLang === 'zh' ? "没找到匹配的旋律，但我依然愿意倾听你的心声。" : "No matching melodies found, but I'm still here to listen.");
            }
        } else {
            finalMessage = step1.message;
        }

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
