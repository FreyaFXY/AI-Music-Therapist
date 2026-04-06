import { state, icons } from './state.js';
import { dom } from './dom.js';
import { dict } from './i18n.js';
import { playTracks, setShuffleMode, setRepeatMode } from './api.js';
import { getDeviceId, pauseTrack, nextTrack, prevTrack, togglePlay, seekTo, getPlayerState } from './player.js';

// 格式化时间 毫秒 -> mm:ss
export function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// 渲染播放列表
export function renderTrackList() {
    if (!dom.trackListContainer) return;
    const d = dict[state.currentLang];
    dom.trackListContainer.innerHTML = '';
    if (dom.trackCountBadge) {
        dom.trackCountBadge.textContent = state.recentTracks.length + d.tracksUnit;
    }

    console.log(`[Playlist] Rendering list with ${state.recentTracks.length} tracks.`);

    state.recentTracks.forEach((track, index) => {
        const item = document.createElement('div');
        item.className = 'track-item';
        if (track.uri === state.currentPlayingUri) {
            item.classList.add('playing-active');
        }

        const imgUrl = track.album?.images[0]?.url || '';
        const artists = track.artists.map(a => a.name).join(', ');

        item.innerHTML = `
            <div class="track-index">${index + 1}</div>
            <img src="${imgUrl}" alt="Cover">
            <div class="track-item-info">
                <strong>${track.name}</strong>
                <span>${artists}</span>
            </div>
            <button class="delete-btn" title="${d.removeTrack}">✕</button>
        `;

        // 拖拽重排
        item.draggable = true;
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', track.localId);
            item.style.opacity = "0.5";
        });
        item.addEventListener('dragend', () => {
            item.style.opacity = "1";
        });
        item.addEventListener('dragover', (e) => {
            e.preventDefault();
            item.style.borderTop = "2px solid var(--accent)";
        });
        item.addEventListener('dragleave', () => {
            item.style.borderTop = "";
        });
        item.addEventListener('drop', async (e) => {
            e.preventDefault();
            item.style.borderTop = "";
            const fromLocalId = e.dataTransfer.getData('text/plain');
            const fromIndex = state.recentTracks.findIndex(t => t.localId == fromLocalId);

            if (fromIndex !== -1 && fromIndex !== index) {
                const playerState = await getPlayerState();
                const currentUriBeforeDrop = playerState?.track_window?.current_track?.uri;
                const activeIndex = state.recentTracks.findIndex(t => t.uri === currentUriBeforeDrop);

                const movedTrack = state.recentTracks.splice(fromIndex, 1)[0];
                state.recentTracks.splice(index, 0, movedTrack);
                
                console.log(`[Playlist] Reorder: from ${fromIndex} to ${index} (ActiveIndex: ${activeIndex})`);
                renderTrackList();

                // 智能同步逻辑
                // Case 1: 拖拽涉及当前播放曲目的“头部”（即已经在历史记录中），则静默更新 UI
                if (activeIndex !== -1 && fromIndex < activeIndex && index < activeIndex) {
                    console.log("[Playlist] Safe reorder inside history. Skipping Spotify sync.");
                } 
                // Case 2: 如果涉及首位变动，手动下发上下文 (劫持逻辑)
                else if (state.recentTracks.length > 0 && currentUriBeforeDrop !== state.recentTracks[0].uri && (index === 0 || fromIndex === 0)) {
                    console.log("[Playlist] Context header changed. Syncing full queue...");
                    await playTracks(state.recentTracks.map(t => t.uri), getDeviceId());
                } 
                // Case 3: 其他影响未来播放的情况，执行同步
                else {
                    console.log("[Playlist] Future queue or active track changed. Syncing...");
                    await syncQueueToSpotify();
                }
            }
        });

        // 播放单曲
        item.addEventListener('click', async () => {
            if (getDeviceId()) {
                const allUris = state.recentTracks.map(t => t.uri);
                await playTracks(allUris, getDeviceId(), index);
                
                if (dom.startListenBtn) dom.startListenBtn.classList.add('hidden');
                if (dom.mainControls) dom.mainControls.classList.remove('hidden');
                if (dom.playingIndicator) dom.playingIndicator.classList.remove('hidden');
            }
        });

        // 移除单曲
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const deletedUri = track.uri;
            const targetIdx = state.recentTracks.findIndex(t => t.localId === track.localId);
            if (targetIdx !== -1) {
                state.recentTracks.splice(targetIdx, 1);
                renderTrackList();

                const playerState = await getPlayerState();
                if (playerState && playerState.track_window.current_track.uri === deletedUri) {
                    if (state.recentTracks.length === 0) {
                        await pauseTrack();
                        dom.nowPlayingTitle.textContent = dict[state.currentLang].emptyQueue;
                        dom.nowPlayingArtist.textContent = dict[state.currentLang].addMusicPls;
                        dom.nowPlayingImg.style.display = 'none';
                    } else {
                        nextTrack();
                    }
                }
            }
        });

        dom.trackListContainer.appendChild(item);
    });
}

// 同步本地列表到 Spotify
export async function syncQueueToSpotify() {
    if (!state.localPlayerReady || state.recentTracks.length === 0) return;
    const playerState = await getPlayerState();
    if (!playerState) return;
    
    const currentTrackUri = playerState.track_window.current_track?.uri;
    const uris = state.recentTracks.map(t => t.uri);
    const activeIndex = state.recentTracks.findIndex(t => t.uri === currentTrackUri);
    const offsetParam = activeIndex >= 0 ? activeIndex : currentTrackUri;

    console.log(`[Spotify Sync] Triggering playTracks (Offset: ${offsetParam}, Position: ${playerState.position}ms)`);
    await playTracks(uris, getDeviceId(), offsetParam, playerState.position);
}

// 更新进度条
export function updateProgressBarUI(position, duration) {
    if (dom.progressCurrent) dom.progressCurrent.textContent = formatTime(position);
    if (dom.progressTotal) dom.progressTotal.textContent = formatTime(duration);
    if (dom.progressBar) {
        dom.progressBar.max = duration;
        dom.progressBar.value = position;
        const percent = duration > 0 ? (position / duration) * 100 : 0;
        dom.progressBar.style.background = `linear-gradient(to right, var(--text-primary) ${percent}%, var(--slider-bg) ${percent}%)`;
    }

    if (dom.miniProgressBar) {
        dom.miniProgressBar.max = duration;
        dom.miniProgressBar.value = position;
        const percent = duration > 0 ? (position / duration) * 100 : 0;
        dom.miniProgressBar.style.background = `linear-gradient(to right, var(--accent) ${percent}%, var(--slider-bg) ${percent}%)`;
    }

    if (dom.miniTimeCurrent) {
        dom.miniTimeCurrent.textContent = `${formatTime(position)} / ${formatTime(duration)}`;
    }
}

// 轮询进度
export function startProgressPoll() {
    if (state.progressInterval) clearInterval(state.progressInterval);
    state.progressInterval = setInterval(async () => {
        if (state.isSeeking) return;
        const playerState = await getPlayerState();
        if (playerState && !playerState.paused) {
            updateProgressBarUI(playerState.position, playerState.duration);
            state.prevPos = playerState.position;
        }
    }, 500);
}

export function stopProgressPoll() {
    if (state.progressInterval) clearInterval(state.progressInterval);
}

// 核心播放状态变动回调
export function onPlayerStateChange(playerState) {
    if (!playerState) return;

    const currentTrack = playerState.track_window.current_track;
    if (currentTrack) {
        // 同步验证：确保歌曲仍在列表中
        const stillInList = state.recentTracks.some(t => t.uri === currentTrack.uri);
        if (!stillInList) {
            if (state.recentTracks.length === 0) {
                pauseTrack();
                dom.nowPlayingTitle.textContent = dict[state.currentLang].emptyQueue;
                dom.nowPlayingArtist.textContent = dict[state.currentLang].addMusicPls;
                dom.nowPlayingImg.style.display = 'none';
                return;
            } else {
                nextTrack();
                return;
            }
        }

        // 顺序模式逻辑
        if (state.playMode === 'sequence' && state.recentTracks.length > 0) {
            const currentIndex = state.recentTracks.findIndex(t => t.uri === currentTrack.uri);
            if (currentIndex > 0) {
                state.recentTracks.splice(0, currentIndex);
                renderTrackList();
            } else if (currentIndex === 0) {
                if (playerState.paused && playerState.position === 0 && state.prevPos > 0 && state.prevPos >= Math.max(0, playerState.duration - 4000)) {
                    state.recentTracks.splice(0, 1);
                    renderTrackList();
                    if (state.recentTracks.length === 0) {
                        pauseTrack();
                        dom.nowPlayingTitle.textContent = dict[state.currentLang].emptyQueue;
                        dom.nowPlayingArtist.textContent = dict[state.currentLang].addMusicPls;
                        dom.nowPlayingImg.style.display = 'none';
                        dom.playingIndicator.classList.add('hidden');
                        dom.playPauseBtn.innerHTML = icons.playIconSVG;
                        state.prevPos = 0;
                        state.currentPlayingUri = null;
                        return;
                    }
                }
            }
        }

        // 更新 UI
        if (dom.nowPlayingTitle) dom.nowPlayingTitle.textContent = currentTrack.name;
        if (dom.nowPlayingArtist) dom.nowPlayingArtist.textContent = currentTrack.artists.map(a => a.name).join(', ');
        if (dom.miniTrackTitle) dom.miniTrackTitle.textContent = currentTrack.name;
        if (dom.miniTrackArtist) dom.miniTrackArtist.textContent = currentTrack.artists.map(a => a.name).join(', ');

        if (currentTrack.album.images && currentTrack.album.images.length > 0) {
            dom.nowPlayingImg.src = currentTrack.album.images[0].url;
            dom.nowPlayingImg.style.display = 'block';
            if (dom.miniCover) dom.miniCover.src = currentTrack.album.images[0].url;
        }

        if (state.currentPlayingUri !== currentTrack.uri) {
            state.currentPlayingUri = currentTrack.uri;
            renderTrackList();
        }
    }

    updateProgressBarUI(playerState.position, playerState.duration);
    state.prevPos = playerState.position;

    if (playerState.paused) {
        if (dom.playingIndicator) dom.playingIndicator.classList.add('hidden');
        if (dom.playPauseBtn) dom.playPauseBtn.innerHTML = icons.playIconSVG;
        if (dom.miniPlayPauseBtn) dom.miniPlayPauseBtn.innerHTML = icons.miniPlayIconSVG;
        stopProgressPoll();
    } else {
        if (dom.playingIndicator) dom.playingIndicator.classList.remove('hidden');
        if (dom.playPauseBtn) dom.playPauseBtn.innerHTML = icons.pauseIconSVG;
        if (dom.miniPlayPauseBtn) dom.miniPlayPauseBtn.innerHTML = icons.miniPauseIconSVG;
        startProgressPoll();
    }
}

// 播放模式切换逻辑
export async function applyPlayModeToSpotify() {
    if (!state.localPlayerReady || !getDeviceId()) return;
    try {
        await setShuffleMode('false', getDeviceId());
        if (state.playMode === 'loop') {
            await setRepeatMode('context', getDeviceId());
        } else if (state.playMode === 'sequence') {
            await setRepeatMode('off', getDeviceId());
        }
        await syncQueueToSpotify();
    } catch (e) {
        console.error("Failed to set mode:", e);
    }
}

const modeLoopSvg = `<polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path>`;
const modeSeqSvg = `<path d="M4 6h16M4 12h16M4 18h11"></path><polyline points="15 15 19 19 23 15"></polyline>`;

export function updatePlayModeUI() {
    const d = dict[state.currentLang];
    if (state.playMode === 'loop') {
        if (dom.modeIconSvg) dom.modeIconSvg.innerHTML = modeLoopSvg;
        if (dom.playModeBtn) dom.playModeBtn.title = d.modeLoop;
    } else if (state.playMode === 'sequence') {
        if (dom.modeIconSvg) dom.modeIconSvg.innerHTML = modeSeqSvg;
        if (dom.playModeBtn) dom.playModeBtn.title = d.modeSeq;
    }
}
