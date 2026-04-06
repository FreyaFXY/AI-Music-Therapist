import { loginWithSpotify, handleRedirectCallback, getAccessToken, logout } from './auth.js';
import { getRecentlyPlayed, getUserProfile, playTracks, setRepeatMode, setShuffleMode, getTopTracks, getLikedTracks, searchTracks } from './api.js';
import { initSpotifyPlayer, togglePlay, nextTrack, prevTrack, pauseTrack, getDeviceId, seekTo, getPlayerState } from './player.js';
import { clearQwenHistory } from './qwen.js';

import { state, icons } from './state.js';
import { dom } from './dom.js';
import { updateUI } from './i18n.js';
import { renderTrackList, onPlayerStateChange, updatePlayModeUI, applyPlayModeToSpotify, formatTime } from './ui-player.js';
import { handleChatSend, hideAiChat, showAiChat } from './ui-chat.js';
import { 
    executeGlobalSearch, 
    clearBatchSelection, 
    updateBatchAddUI, 
    finalizeBatchAdd,
    renderSearchAlbums
} from './ui-search.js';

// --- 初始化与核心逻辑 ---

// 渲染用户信息
function renderUserProfile(profile) {
    if (!profile) return;
    dom.userNameEl.textContent = profile.display_name;
    if (profile.images && profile.images.length > 0) {
        dom.userAvatarEl.src = profile.images[0].url;
        state.currentUserAvatarUrl = profile.images[0].url;
    } else {
        const defaultAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a0a0a0'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/%3E%3C/svg%3E";
        dom.userAvatarEl.src = defaultAvatar;
        state.currentUserAvatarUrl = defaultAvatar;
    }
    dom.userAvatarEl.classList.remove('hidden');
}

// 视图切换
function showLoginView() {
    dom.loginView.classList.add('active');
    dom.loginView.classList.remove('hidden');
    dom.playerView.classList.add('hidden');
    dom.playerView.classList.remove('active');
}

function showPlayerView() {
    dom.loginView.classList.add('hidden');
    dom.loginView.classList.remove('active');
    dom.playerView.classList.add('active');
    dom.playerView.classList.remove('hidden');
}

// 启动播放器应用
async function startPlaybackApp(autoPlay = false) {
    showPlayerView();

    try {
        const [profile, initialRecent] = await Promise.all([
            getUserProfile(),
            getRecentlyPlayed(10)
        ]);

        if (profile && profile.country) state.userCountry = profile.country;
        renderUserProfile(profile);

        const tracksMap = new Map();
        initialRecent.forEach(t => tracksMap.set(t.uri, t));

        if (tracksMap.size < 10) {
            const top = await getTopTracks(20);
            top.forEach(t => { if (tracksMap.size < 10) tracksMap.set(t.uri, t); });
        }
        if (tracksMap.size < 10) {
            const liked = await getLikedTracks(20);
            liked.forEach(t => { if (tracksMap.size < 10) tracksMap.set(t.uri, t); });
        }
        if (tracksMap.size < 10) {
            const fallback = await searchTracks("Healing Zen Music", 10);
            fallback.forEach(t => { if (tracksMap.size < 10) tracksMap.set(t.uri, t); });
        }

        state.recentTracks = Array.from(tracksMap.values()).slice(0, 10).map(t => ({ ...t, localId: Date.now() + Math.random() }));
        renderTrackList();

        if (state.recentTracks.length > 0) {
            const firstTrack = state.recentTracks[0];
            dom.nowPlayingTitle.textContent = firstTrack.name;
            dom.nowPlayingArtist.textContent = firstTrack.artists.map(a => a.name).join(', ');
            if (firstTrack.album.images[0]) {
                dom.nowPlayingImg.src = firstTrack.album.images[0].url;
            }
        }

        await initSpotifyPlayer(async (deviceId) => {
            state.localPlayerReady = true;
            console.log("Player SDK 已就绪, Device ID:", deviceId);
            await applyPlayModeToSpotify();

            if (state.recentTracks.length > 0) {
                if (autoPlay) {
                    const uris = state.recentTracks.map(t => t.uri);
                    playTracks(uris, deviceId).then(() => {
                        dom.startListenBtn.classList.add('hidden');
                        dom.mainControls.classList.remove('hidden');
                    }).catch(err => {
                        console.error('Autoplay failed', err);
                        dom.startListenBtn.classList.remove('hidden');
                        dom.mainControls.classList.add('hidden');
                    });
                } else {
                    dom.startListenBtn.classList.remove('hidden');
                    dom.mainControls.classList.add('hidden');
                }
            }
        }, onPlayerStateChange);

    } catch (err) {
        console.error("加载数据或初始化播放器失败: ", err);
        showLoginView();
    }
}

// 主题切换
function applyTheme(themeValue) {
    const sunIcon = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
    const moonIcon = `<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

    if (themeValue === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        dom.themeToggleBtn.innerHTML = moonIcon;
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        dom.themeToggleBtn.innerHTML = sunIcon;
    }
    localStorage.setItem('spotify_ui_theme', themeValue);
}

// --- 事件绑定 ---

function bindEvents() {
    // 语言切换
    dom.langToggleBtn.addEventListener('click', () => {
        state.currentLang = state.currentLang === 'zh' ? 'en' : 'zh';
        updateUI(state, dom, { updatePlayModeUI, renderTrackList, updateBatchAddUI });
    });

    // 授权
    dom.loginBtn.addEventListener('click', loginWithSpotify);
    dom.logoutBtn.addEventListener('click', () => {
        logout();
        clearQwenHistory();
        showLoginView();
    });

    // 播放列表侧边栏
    dom.togglePlaylistBtn.addEventListener('click', () => {
        dom.appPanel.classList.toggle('show-playlist');
        dom.togglePlaylistBtn.classList.toggle('active');
    });

    // 搜索面板
    dom.addTrackBtn.addEventListener('click', () => {
        dom.appPanel.classList.add('search-active');
    });
    dom.backToPlayerBtn.addEventListener('click', () => {
        dom.appPanel.classList.remove('search-active');
        clearBatchSelection();
    });
    dom.globalSearchBtn.addEventListener('click', executeGlobalSearch);
    dom.globalSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') executeGlobalSearch();
    });
    dom.searchBreadcrumbs.addEventListener('click', () => {
        state.currentSearchLevel = 0;
        dom.searchBreadcrumbs.classList.add('hidden');
        clearBatchSelection();
        state.lastSearchQuery = state.rootSearchQuery;
        state.lastSearchType = state.rootSearchType;
        state.currentSearchOffset = state.rootSearchOffset;
        renderSearchAlbums(state.cachedRootData, false, state.rootSearchHasMore);
    });
    dom.selectAllCb.addEventListener('change', () => {
        const isChecked = dom.selectAllCb.checked;
        const allCbs = dom.globalSearchResults.querySelectorAll('.track-select-cb');
        allCbs.forEach(cb => {
            cb.checked = isChecked;
            const track = state.searchResultMap.get(cb.value);
            if (track) {
                if (isChecked) state.selectedTracksToInject.set(cb.value, track);
                else state.selectedTracksToInject.delete(cb.value);
            }
        });
        updateBatchAddUI();
    });
    dom.batchAddBtn.addEventListener('click', () => {
        if (state.selectedTracksToInject.size === 0) return;
        const trackArr = Array.from(state.selectedTracksToInject.values());
        const skipWarning = localStorage.getItem('spotify_skip_duplicate_warn') === 'true';
        const hasDup = trackArr.some(track => state.recentTracks.some(t => t.uri === track.uri));
        if (hasDup && !skipWarning) dom.duplicateModal.classList.remove('hidden');
        else finalizeBatchAdd(trackArr);
    });
    dom.dupCancelBtn.addEventListener('click', () => dom.duplicateModal.classList.add('hidden'));
    dom.dupConfirmBtn.addEventListener('click', () => {
        if (dom.skipDuplicateCb.checked) localStorage.setItem('spotify_skip_duplicate_warn', 'true');
        dom.duplicateModal.classList.add('hidden');
        finalizeBatchAdd(Array.from(state.selectedTracksToInject.values()));
    });

    // AI 聊天
    dom.aiChatBtn.addEventListener('click', showAiChat);
    dom.closeChatBtn.addEventListener('click', hideAiChat);
    dom.sendChatBtn.addEventListener('click', handleChatSend);
    dom.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleChatSend();
    });

    // 播放控制
    dom.playModeBtn.addEventListener('click', async () => {
        state.playMode = state.playMode === 'loop' ? 'sequence' : 'loop';
        updatePlayModeUI();
        await applyPlayModeToSpotify();
    });
    dom.themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });
    dom.startListenBtn.addEventListener('click', async () => {
        if (!state.localPlayerReady || state.recentTracks.length === 0) return;
        hideAiChat();
        await playTracks(state.recentTracks.map(t => t.uri), getDeviceId());
        dom.startListenBtn.classList.add('hidden');
        dom.mainControls.classList.remove('hidden');
    });
    dom.prevBtn.addEventListener('click', prevTrack);
    dom.playPauseBtn.addEventListener('click', togglePlay);
    dom.nextBtn.addEventListener('click', async () => {
        if (state.playMode === 'sequence' && state.recentTracks.length === 1) {
            state.recentTracks.splice(0, 1);
            renderTrackList();
            await pauseTrack();
            dom.nowPlayingTitle.textContent = dict[state.currentLang].emptyQueue;
            dom.nowPlayingArtist.textContent = dict[state.currentLang].addMusicPls;
            dom.nowPlayingImg.style.display = 'none';
            dom.playingIndicator.classList.add('hidden');
            dom.playPauseBtn.innerHTML = icons.playIconSVG;
            state.currentPlayingUri = null;
        } else {
            nextTrack();
        }
    });

    // 进度条拖动
    dom.progressBar.addEventListener('input', () => {
        state.isSeeking = true;
        dom.progressCurrent.textContent = formatTime(dom.progressBar.value);
        const percent = dom.progressBar.max > 0 ? (dom.progressBar.value / dom.progressBar.max) * 100 : 0;
        dom.progressBar.style.background = `linear-gradient(to right, var(--text-primary) ${percent}%, var(--slider-bg) ${percent}%)`;
    });
    dom.progressBar.addEventListener('change', async () => {
        const newPosition = parseInt(dom.progressBar.value, 10);
        if (state.playMode === 'sequence' && state.recentTracks.length === 1 && newPosition >= dom.progressBar.max - 2000) {
            state.recentTracks.splice(0, 1);
            renderTrackList();
            await pauseTrack();
            dom.nowPlayingTitle.textContent = dict[state.currentLang].emptyQueue;
            dom.nowPlayingArtist.textContent = dict[state.currentLang].addMusicPls;
            dom.nowPlayingImg.style.display = 'none';
            dom.playingIndicator.classList.add('hidden');
            dom.playPauseBtn.innerHTML = icons.playIconSVG;
            state.currentPlayingUri = null;
            state.isSeeking = false;
            return;
        }
        await seekTo(newPosition);
        state.isSeeking = false;
    });

    // 迷你播放器
    if (dom.miniPlayPauseBtn) dom.miniPlayPauseBtn.addEventListener('click', togglePlay);
    if (dom.miniPrevBtn) dom.miniPrevBtn.addEventListener('click', prevTrack);
    if (dom.miniNextBtn) dom.miniNextBtn.addEventListener('click', nextTrack);
    if (dom.miniProgressBar) {
        dom.miniProgressBar.addEventListener('input', (e) => {
            state.isSeeking = true;
            const seekPos = parseInt(e.target.value);
            const percent = (seekPos / dom.miniProgressBar.max) * 100;
            dom.miniProgressBar.style.background = `linear-gradient(to right, var(--accent) ${percent}%, var(--slider-bg) ${percent}%)`;
            seekTo(seekPos);
        });
        dom.miniProgressBar.addEventListener('change', () => { state.isSeeking = false; });
    }
    if (dom.miniCover) dom.miniCover.addEventListener('click', hideAiChat);

    dom.rewindBtn.addEventListener('click', async () => {
        const ps = await getPlayerState();
        if (ps) await seekTo(Math.max(0, ps.position - 15000));
    });
    dom.forwardBtn.addEventListener('click', async () => {
        const ps = await getPlayerState();
        if (ps) await seekTo(Math.min(ps.duration, ps.position + 15000));
    });
}

// 入口点
async function init() {
    if (window.opener && (window.location.search.includes('code=') || window.location.search.includes('error='))) {
        const success = await handleRedirectCallback();
        if (success) window.opener.postMessage('spotify-login-success', window.location.origin);
        else window.opener.postMessage('spotify-login-error', window.location.origin);
        window.close();
        return;
    }

    if (window.location.search.includes('code=')) {
        const success = await handleRedirectCallback();
        if (success) await startPlaybackApp(false);
        else {
            alert(dict[state.currentLang].authError);
            showLoginView();
        }
        return;
    }

    window.addEventListener('message', async (event) => {
        if (event.origin !== window.location.origin) return;
        if (event.data === 'spotify-login-success') await startPlaybackApp(true);
        else if (event.data === 'spotify-login-error') {
            alert(dict[state.currentLang].authError);
            showLoginView();
        }
    });

    const token = getAccessToken();
    if (token) await startPlaybackApp(false);
    else showLoginView();
}

// 启动
applyTheme(localStorage.getItem('spotify_ui_theme') || 'dark');
updateUI(state, dom, { updatePlayModeUI, renderTrackList, updateBatchAddUI });
bindEvents();
init();
