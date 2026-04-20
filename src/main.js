import { loginWithSpotify, handleRedirectCallback, getAccessToken, logout, resetPersonalData } from './auth.js';
import { getRecentlyPlayed, getUserProfile, playTracks, setRepeatMode, setShuffleMode, getTopTracks, getLikedTracks, searchTracks } from './api.js';
import { initSpotifyPlayer, togglePlay, nextTrack, prevTrack, pauseTrack, getDeviceId, seekTo, getPlayerState } from './player.js';
import { clearQwenHistory } from './qwen.js';

import { state, icons } from './state.js';
import { dom } from './dom.js';
import { updateUI, dict } from './i18n.js';
import { renderTrackList, onPlayerStateChange, updatePlayModeUI, applyPlayModeToSpotify, formatTime } from './ui-player.js';
import { handleChatSend, hideAiChat, showAiChat, registerViewActions, refreshStateMonitor, initChatWelcomeMonitor } from './ui-chat.js';
import {
    executeGlobalSearch,
    clearBatchSelection,
    updateBatchAddUI,
    finalizeBatchAdd,
    renderSearchAlbums
} from './ui-search.js';
import { config } from './config.js';

// --- 初始化与核心逻辑 ---

// 渲染用户信息
function renderUserProfile(profile) {
    if (!profile) return;
    
    // 同步渲染兴趣标签
    renderDebugTags();

    // 根据用户要求，隐藏播放器界面的个人头像与名字
    if (dom.userNameEl) dom.userNameEl.classList.add('hidden');
    if (dom.userAvatarEl) dom.userAvatarEl.classList.add('hidden');

    // 在 Debug 面板中显示账号简要信息（行模式）
    if (dom.debugProfileData) {
        const avatarUrl = (profile.images && profile.images.length > 0) ? profile.images[0].url : "";
        const badgeClass = profile.product === 'premium' ? 'premium-badge' : 'premium-badge free-badge';
        const badgeText = profile.product === 'premium' ? 'Premium' : 'Free';

        dom.debugProfileData.innerHTML = `
            <img src="${avatarUrl}" class="debug-avatar" onerror="this.src='${state.currentUserAvatarUrl}'">
            <div class="debug-info-col">
                <div class="debug-id" title="${profile.id}">${profile.display_name}</div>
                <div class="${badgeClass}">${badgeText}</div>
            </div>
            <button id="dynamic-logout-btn" class="btn secondary small" style="padding: 4px 10px; font-size: 11px;">${dict[state.currentLang].switchAccount}</button>
        `;

        // 为动态生成的登出按钮绑定事件
        const dynLogout = document.getElementById('dynamic-logout-btn');
        if (dynLogout) {
            dynLogout.onclick = () => {
                logout();
                clearQwenHistory();
            };
        }
    }

    // 绑定主界面的用户登出按钮 (原重置身份)
    if (dom.userLogoutBtn) {
        dom.userLogoutBtn.onclick = () => {
            resetPersonalData();
        };
    }

    // 默认头像用于聊天记录占位
    state.currentUserAvatarUrl = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a0a0a0'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/%3E%3C/svg%3E";
}

// 在 Debug 面板中渲染兴趣标签
function renderDebugTags() {
    // 自动重试获取 DOM，防止初始化顺序导致的问题
    const tagsData = dom.debugTagsData || (dom.debugTagsData = document.getElementById('debug-tags-data'));
    if (!tagsData) return;
    
    if (state.userTags.length === 0) {
        tagsData.innerHTML = `<span class="loading-text" style="opacity:0.5; font-size:12px;">${dict[state.currentLang].noTags}</span>`;
        return;
    }
    
    const d = dict[state.currentLang];
    tagsData.innerHTML = state.userTags.map(tag => {
        const tagName = d.genres[tag] || tag;
        return `<span class="debug-tag-badge">${tagName}</span>`;
    }).join('');
}

// 视图切换
function showLoginView() {
    hideAllViews();
    if (dom.loginView) {
        dom.loginView.classList.remove('hidden');
        dom.loginView.classList.add('active');
    }
}

function hideAllViews() {
    [
        dom.emailView, dom.genreView, dom.scenarioView, 
        dom.currentEmotionView, dom.targetEmotionView, dom.playlistLengthView,
        dom.disclaimerView, dom.loginView, dom.playerView
    ].forEach(v => {
        if (v) {
            v.classList.add('hidden');
            v.classList.remove('active');
        }
    });
}

function showEmailView() {
    hideAllViews();
    if (dom.emailView) {
        dom.emailView.classList.remove('hidden');
        dom.emailView.classList.add('active');
    }
}

function showDisclaimerView() {
    hideAllViews();
    if (dom.disclaimerView) {
        dom.disclaimerView.classList.remove('hidden');
        dom.disclaimerView.classList.add('active');
    }
}

function showGenreView() {
    hideAllViews();
    if (dom.genreView) {
        dom.genreView.classList.remove('hidden');
        dom.genreView.classList.add('active');
        updateUI(state, dom, { renderGenreChips, renderScenarioChips, renderCurrentEmotionChips, renderTargetEmotionChips, renderDebugTags });
    }
}

function showScenarioView() {
    hideAllViews();
    if (dom.scenarioView) {
        dom.scenarioView.classList.remove('hidden');
        dom.scenarioView.classList.add('active');
        updateUI(state, dom, { renderGenreChips, renderScenarioChips, renderCurrentEmotionChips, renderTargetEmotionChips, renderDebugTags });
    }
}

function showCurrentEmotionView() {
    hideAllViews();
    if (dom.currentEmotionView) {
        dom.currentEmotionView.classList.remove('hidden');
        dom.currentEmotionView.classList.add('active');
        updateUI(state, dom, { renderGenreChips, renderScenarioChips, renderCurrentEmotionChips, renderTargetEmotionChips, renderDebugTags });
    }
}

function showTargetEmotionView() {
    hideAllViews();
    if (dom.targetEmotionView) {
        dom.targetEmotionView.classList.remove('hidden');
        dom.targetEmotionView.classList.add('active');
        updateUI(state, dom, { renderGenreChips, renderScenarioChips, renderCurrentEmotionChips, renderTargetEmotionChips, renderDebugTags });
    }
}

function showPlaylistLengthView() {
    hideAllViews();
    if (dom.playlistLengthView) {
        dom.playlistLengthView.classList.remove('hidden');
        dom.playlistLengthView.classList.add('active');
        // 同步当前状态到 UI
        if (dom.playlistLengthSlider) {
            dom.playlistLengthSlider.value = state.v2CollectedState.playlist_length || 6;
            if (dom.playlistLengthValue) dom.playlistLengthValue.textContent = dom.playlistLengthSlider.value;
        }
        updateUI(state, dom, { renderGenreChips, renderScenarioChips, renderCurrentEmotionChips, renderTargetEmotionChips, renderDebugTags });
    }
}

function showPlayerView() {
    hideAllViews();
    if (dom.playerView) {
        dom.playerView.classList.remove('hidden');
        dom.playerView.classList.add('active');
    }
}

/**
 * 检查入站状态并显示相应视图
 * 流程：Spotify Login -> Email -> Genre -> Disclaimer -> Player
 */
async function checkOnboardingStatus() {
    // 只要有 token 就尝试同步一次用户信息到 Debug 面板
    if (getAccessToken()) {
        try {
            const profile = await getUserProfile();
            renderUserProfile(profile);
            if (profile && profile.country) state.userCountry = profile.country;
        } catch (e) {
            console.warn("Proactive profile sync failed:", e);
        }
    }

    const savedEmail = localStorage.getItem('app_user_email');
    const savedTags = localStorage.getItem('app_user_tags');
    const disclaimerAccepted = localStorage.getItem('app_disclaimer_accepted') === 'true';
    
    if (!savedEmail) {
        showEmailView();
    } else if (!disclaimerAccepted) {
        state.userEmail = savedEmail;
        state.userTags = savedTags ? JSON.parse(savedTags) : [];
        state.v2CollectedState.music_preferences = [...state.userTags]; // 同步到 V2
        showDisclaimerView();
    } else {
        state.userEmail = savedEmail;
        state.userTags = savedTags ? JSON.parse(savedTags) : [];
        state.v2CollectedState.music_preferences = [...state.userTags]; // 同步到 V2
        await startPlaybackApp();
    }
}

// 预定义流派列表
const GENRES = [
    "Electronic", "Rock", "Metal", "Alternative", "Hip-hop", "Pop", "Jazz", 
    "Folk", "Classical", "Lo-fi", "Ambient", "R&B", "Soul", "Indie", 
    "Punk", "Experimental", "Soundtrack", "Blues", "Country"
];

function renderGenreChips() {
    if (!dom.genreContainer) return;
    dom.genreContainer.innerHTML = '';
    
    // 合并静态列表与当前 state 中已有的 ad-hoc 标签
    const currentTags = state.v2CollectedState.music_preferences || [];
    const allOptions = Array.from(new Set([...GENRES, ...currentTags, ...state.userTags]));

    allOptions.forEach(genre => {
        const chip = document.createElement('div');
        chip.className = 'genre-chip';
        // V2 优先使用 music_preferences，V1/V0 使用 userTags
        const isSelected = state.aiVersion === 'v2' 
            ? state.v2CollectedState.music_preferences.includes(genre)
            : state.userTags.includes(genre);

        if (isSelected) chip.classList.add('selected');
        
        const d = dict[state.currentLang];
        chip.textContent = d.genres[genre] || genre;
        
        chip.addEventListener('click', () => {
            if (state.aiVersion === 'v2') {
                if (state.v2CollectedState.music_preferences.includes(genre)) {
                    state.v2CollectedState.music_preferences = state.v2CollectedState.music_preferences.filter(t => t !== genre);
                    chip.classList.remove('selected');
                } else {
                    state.v2CollectedState.music_preferences.push(genre);
                    chip.classList.add('selected');
                }
            } else {
                if (state.userTags.includes(genre)) {
                    state.userTags = state.userTags.filter(t => t !== genre);
                    chip.classList.remove('selected');
                } else {
                    state.userTags.push(genre);
                    chip.classList.add('selected');
                }
            }
            updateGenreNextBtn();
            renderDebugTags();
        });
        
        dom.genreContainer.appendChild(chip);
    });
    updateGenreNextBtn();
    renderDebugTags();
}

function updateGenreNextBtn() {
    if (!dom.genreNextBtn) return;
    const currentTags = state.aiVersion === 'v2' ? state.v2CollectedState.music_preferences : state.userTags;
    if (currentTags.length >= 3) {
        dom.genreNextBtn.disabled = false;
        dom.genreNextBtn.classList.remove('disabled');
    } else {
        dom.genreNextBtn.disabled = true;
        dom.genreNextBtn.classList.add('disabled');
    }
}

const SCENARIOS = ["Home", "Office", "Commuting", "Gym", "Outdoors", "Cafe", "Bedtime", "Studying", "Driving", "Yoga/Meditation", "Party", "Walking", "Working Out", "Cooking", "Gaming"];
const EMOTIONS = ["Stress", "Tired", "Happy", "Sad", "Anxious", "Calm", "Angry", "Bored", "Lonely", "Excited", "Peaceful", "Frustrated", "Melancholy", "Energetic", "Neutral"];
const TARGETS = ["Focus", "Relax", "Energy", "Healing", "Sleep", "Joy", "Inspiration", "Confidence", "Motivation", "Comfort", "Creativity", "Euphoria", "Tranquility"];

function renderScenarioChips() {
    if (!dom.scenarioContainer) return;
    dom.scenarioContainer.innerHTML = '';
    const d = dict[state.currentLang];
    
    const currentScenarios = state.v2CollectedState.scenario || [];
    const allOptions = Array.from(new Set([...SCENARIOS, ...currentScenarios]));

    allOptions.forEach(item => {
        const chip = document.createElement('div');
        chip.className = 'genre-chip';
        if (state.v2CollectedState.scenario.includes(item)) chip.classList.add('selected');
        chip.textContent = d.scenarios[item] || item;
        
        chip.addEventListener('click', () => {
            if (state.v2CollectedState.scenario.includes(item)) {
                state.v2CollectedState.scenario = state.v2CollectedState.scenario.filter(s => s !== item);
                chip.classList.remove('selected');
            } else {
                state.v2CollectedState.scenario.push(item);
                chip.classList.add('selected');
            }
            updateScenarioNextBtn();
        });
        dom.scenarioContainer.appendChild(chip);
    });
    updateScenarioNextBtn();
}

function updateScenarioNextBtn() {
    if (!dom.scenarioNextBtn) return;
    if (state.v2CollectedState.scenario.length >= 1) {
        dom.scenarioNextBtn.disabled = false;
        dom.scenarioNextBtn.classList.remove('disabled');
    } else {
        dom.scenarioNextBtn.disabled = true;
        dom.scenarioNextBtn.classList.add('disabled');
    }
}

function renderCurrentEmotionChips() {
    if (!dom.currentEmotionContainer) return;
    dom.currentEmotionContainer.innerHTML = '';
    const d = dict[state.currentLang];
    
    const currentEmotions = state.v2CollectedState.current_emotion || [];
    const allOptions = Array.from(new Set([...EMOTIONS, ...currentEmotions]));

    allOptions.forEach(item => {
        const chip = document.createElement('div');
        chip.className = 'genre-chip';
        if (state.v2CollectedState.current_emotion.includes(item)) chip.classList.add('selected');
        chip.textContent = d.emotions[item] || item;
        
        chip.addEventListener('click', () => {
            if (state.v2CollectedState.current_emotion.includes(item)) {
                state.v2CollectedState.current_emotion = state.v2CollectedState.current_emotion.filter(s => s !== item);
                chip.classList.remove('selected');
            } else {
                state.v2CollectedState.current_emotion.push(item);
                chip.classList.add('selected');
            }
            updateCurrentEmotionNextBtn();
        });
        dom.currentEmotionContainer.appendChild(chip);
    });
    updateCurrentEmotionNextBtn();
}

function updateCurrentEmotionNextBtn() {
    if (!dom.currentEmotionNextBtn) return;
    if (state.v2CollectedState.current_emotion.length >= 1) {
        dom.currentEmotionNextBtn.disabled = false;
        dom.currentEmotionNextBtn.classList.remove('disabled');
    } else {
        dom.currentEmotionNextBtn.disabled = true;
        dom.currentEmotionNextBtn.classList.add('disabled');
    }
}

function renderTargetEmotionChips() {
    if (!dom.targetEmotionContainer) return;
    dom.targetEmotionContainer.innerHTML = '';
    const d = dict[state.currentLang];
    
    const currentTargets = state.v2CollectedState.target_emotion || [];
    const allOptions = Array.from(new Set([...TARGETS, ...currentTargets]));

    allOptions.forEach(item => {
        const chip = document.createElement('div');
        chip.className = 'genre-chip';
        if (state.v2CollectedState.target_emotion.includes(item)) chip.classList.add('selected');
        chip.textContent = d.targets[item] || item;
        
        chip.addEventListener('click', () => {
            if (state.v2CollectedState.target_emotion.includes(item)) {
                state.v2CollectedState.target_emotion = state.v2CollectedState.target_emotion.filter(s => s !== item);
                chip.classList.remove('selected');
            } else {
                state.v2CollectedState.target_emotion.push(item);
                chip.classList.add('selected');
            }
            updateTargetEmotionNextBtn();
        });
        dom.targetEmotionContainer.appendChild(chip);
    });
    updateTargetEmotionNextBtn();
}

function updateTargetEmotionNextBtn() {
    if (!dom.targetEmotionNextBtn) return;
    if (state.v2CollectedState.target_emotion.length >= 1) {
        dom.targetEmotionNextBtn.disabled = false;
        dom.targetEmotionNextBtn.classList.remove('disabled');
    } else {
        dom.targetEmotionNextBtn.disabled = true;
        dom.targetEmotionNextBtn.classList.add('disabled');
    }
}

// 从用户选中的标签中，为每个标签检索结果前10，汇聚后随机取10首作为初始播放列表
async function generateInitialTracksByTags() {
    if (state.userTags.length === 0) {
        // 无标签时，默认使用疗愈乐
        return await searchTracks("Healing Zen Music", 10);
    }

    let allCandidates = [];
    // 并发搜索所有标签
    const results = await Promise.all(
        state.userTags.map(tag => searchTracks(tag, 10))
    );

    // 汇总去重（以 URI 为准）
    const trackMap = new Map();
    results.flat().forEach(t => {
        if (t && t.uri) trackMap.set(t.uri, t);
    });
    allCandidates = Array.from(trackMap.values());

    // 随机洗牌 (Fisher-Yates Shuffle)
    for (let i = allCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allCandidates[i], allCandidates[j]] = [allCandidates[j], allCandidates[i]];
    }

    return allCandidates.slice(0, 10);
}

// 启动播放器应用
async function startPlaybackApp() {
    showPlayerView();

    try {
        // 依然获取 Profile 以同步国别和基础信息
        const profile = await getUserProfile();
        if (profile && profile.country) state.userCountry = profile.country;
        renderUserProfile(profile);

        // 初始化为空列表
        state.recentTracks = [];
        renderTrackList();

        // 清空当前播放状态文本
        dom.nowPlayingTitle.textContent = dict[state.currentLang].waitingTrack || "...";
        dom.nowPlayingArtist.textContent = dict[state.currentLang].waitingArtist || "...";
        dom.nowPlayingImg.style.display = 'none';

        await initSpotifyPlayer(async (deviceId) => {
            state.localPlayerReady = true;
            console.log("Player SDK 已就绪, Device ID:", deviceId);
            await applyPlayModeToSpotify();

            // 强制初始暂停
            await pauseTrack();

            // 只要播放器就绪，就显示“开始播放”按钮，此时不预拉取歌曲
            dom.startListenBtn.classList.remove('hidden');
            dom.mainControls.classList.add('hidden');
        }, onPlayerStateChange);

    } catch (err) {
        console.error("加载数据或初始化播放器失败: ", err);
        showLoginView();
    }
}

// 最终完成启动播放的逻辑（从开始按钮或流派选择后触发）
async function handleFinalizeStartPlayback() {
    if (!state.localPlayerReady) return;

    // 只要进入此流程，就尝试拉取（或重新拉取）歌曲以匹配最新标签
    // 这里我们可以根据需要决定是否每次都强制重新生成
    // 根据用户要求 "在用户更新偏好/跳过后才跳转"，建议重新生成以体现“更新”
    
    // 显示加载状态
    if (dom.startListenBtn) {
        dom.startListenBtn.textContent = (state.currentLang === 'zh' ? '正在加载...' : 'Loading...');
        dom.startListenBtn.disabled = true;
    }
    if (dom.genreNextBtn) {
        dom.genreNextBtn.disabled = true;
        dom.genreNextBtn.textContent = (state.currentLang === 'zh' ? '加载中...' : 'Loading...');
    }

    try {
        const initialTracks = await generateInitialTracksByTags();
        state.recentTracks = initialTracks.map(t => ({
            ...t,
            localId: Date.now() + Math.random()
        }));
        renderTrackList();
        
        if (state.recentTracks.length > 0) {
            showPlayerView();
            showAiChat();
            await playTracks(state.recentTracks.map(t => t.uri), getDeviceId());
            
            if (dom.startListenBtn) dom.startListenBtn.classList.add('hidden');
            if (dom.mainControls) dom.mainControls.classList.remove('hidden');
        }
    } catch (err) {
        console.error("Finalize playback failed:", err);
    } finally {
        state.isInStartPlaybackFlow = false;
        // 还原按钮状态（如果还需要显示的话）
        if (dom.genreNextBtn) {
            dom.genreNextBtn.disabled = false;
            dom.genreNextBtn.textContent = (state.currentLang === 'zh' ? '下一步' : 'Next');
        }
        if (dom.startListenBtn) {
            dom.startListenBtn.disabled = false;
            dom.startListenBtn.textContent = (state.currentLang === 'zh' ? '开始播放' : 'Start Playing');
        }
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
    localStorage.setItem('app_ui_theme', themeValue);
}

// --- 事件绑定 ---

function bindEvents() {
    // 语言切换
    dom.langToggleBtn.addEventListener('click', () => {
        state.currentLang = state.currentLang === 'zh' ? 'en' : 'zh';
        updateUI(state, dom, { 
            updatePlayModeUI, 
            renderTrackList, 
            updateBatchAddUI,
            renderGenreChips,
            renderScenarioChips,
            renderCurrentEmotionChips,
            renderTargetEmotionChips,
            renderDebugTags
        });
        // 关键：语言切换后，同步刷新正在显示的 AI 状态监控面板
        refreshStateMonitor();
    });

    // 授权
    dom.loginBtn.addEventListener('click', loginWithSpotify);
    
    // --- 入站流程事件 ---
    if (dom.emailNextBtn) {
        dom.emailNextBtn.addEventListener('click', () => {
            const email = dom.emailInput.value.trim();
            if (!email) {
                alert('Please enter your email / 请输入邮箱');
                return;
            }
            state.userEmail = email;
            const rememberEmail = dom.rememberEmailCb.checked;
            
            if (rememberEmail) {
                localStorage.setItem('app_user_email', email);
            } else {
                localStorage.removeItem('app_user_email');
                localStorage.removeItem('app_user_tags'); // 不记住邮箱就不记住 tags
            }

            if (localStorage.getItem('app_disclaimer_accepted') === 'true') {
                startPlaybackApp();
            } else {
                showDisclaimerView();
            }
        });
    }

    if (dom.genreNextBtn) {
        dom.genreNextBtn.addEventListener('click', () => {
            const currentTags = state.aiVersion === 'v2' ? state.v2CollectedState.music_preferences : state.userTags;
            if (currentTags.length < 3) return;

            if (state.aiVersion === 'v2') {
                state.userTags = [...state.v2CollectedState.music_preferences];
            }
            
            // 只要记住邮箱，就记住 tags
            if (localStorage.getItem('app_user_email')) {
                localStorage.setItem('app_user_tags', JSON.stringify(state.userTags));
            }
            
            if (state.isInStartPlaybackFlow) {
                showScenarioView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    if (dom.genreSkipBtn) {
        dom.genreSkipBtn.addEventListener('click', () => {
            state.userTags = []; // 跳过时清空当前选择
            
            if (state.isInStartPlaybackFlow) {
                showScenarioView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    // --- Scenario Events ---
    if (dom.scenarioNextBtn) {
        dom.scenarioNextBtn.addEventListener('click', () => {
            if (state.v2CollectedState.scenario.length < 1) return;
            if (state.isInStartPlaybackFlow) {
                showCurrentEmotionView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }
    if (dom.scenarioSkipBtn) {
        dom.scenarioSkipBtn.addEventListener('click', () => {
            state.v2CollectedState.scenario = [];
            if (state.isInStartPlaybackFlow) {
                showCurrentEmotionView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    // --- Current Emotion Events ---
    if (dom.currentEmotionNextBtn) {
        dom.currentEmotionNextBtn.addEventListener('click', () => {
            if (state.v2CollectedState.current_emotion.length < 1) return;
            if (state.isInStartPlaybackFlow) {
                showTargetEmotionView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }
    if (dom.currentEmotionSkipBtn) {
        dom.currentEmotionSkipBtn.addEventListener('click', () => {
            state.v2CollectedState.current_emotion = [];
            if (state.isInStartPlaybackFlow) {
                showTargetEmotionView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    // --- Target Emotion Events ---
    if (dom.targetEmotionNextBtn) {
        dom.targetEmotionNextBtn.addEventListener('click', () => {
            if (state.v2CollectedState.target_emotion.length < 1) return;
            if (state.isInStartPlaybackFlow) {
                showPlaylistLengthView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }
    if (dom.targetEmotionSkipBtn) {
        dom.targetEmotionSkipBtn.addEventListener('click', () => {
            state.v2CollectedState.target_emotion = [];
            if (state.isInStartPlaybackFlow) {
                showPlaylistLengthView();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    // --- Playlist Length Events ---
    if (dom.playlistLengthSlider) {
        dom.playlistLengthSlider.addEventListener('input', (e) => {
            const val = e.target.value;
            if (dom.playlistLengthValue) dom.playlistLengthValue.textContent = val;
            state.v2CollectedState.playlist_length = parseInt(val, 10);
        });
    }
    if (dom.playlistLengthNextBtn) {
        dom.playlistLengthNextBtn.addEventListener('click', () => {
            if (state.isInStartPlaybackFlow) {
                handleFinalizeStartPlayback();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }
    if (dom.playlistLengthSkipBtn) {
        dom.playlistLengthSkipBtn.addEventListener('click', () => {
            state.v2CollectedState.playlist_length = 6; 
            if (state.isInStartPlaybackFlow) {
                handleFinalizeStartPlayback();
            } else {
                showPlayerView();
                showAiChat();
            }
        });
    }

    if (dom.acceptDisclaimerCb) {
        dom.acceptDisclaimerCb.addEventListener('change', () => {
            // 联动功能：勾选“同意”时自动勾选“记住选择”
            if (dom.acceptDisclaimerCb.checked && dom.rememberConsentCb) {
                dom.rememberConsentCb.checked = true;
            }
        });
    }

    if (dom.disclaimerAcceptBtn) {
        dom.disclaimerAcceptBtn.addEventListener('click', () => {
            if (!dom.acceptDisclaimerCb.checked) {
                alert('Please accept the disclaimer / 请接受免责协议');
                return;
            }
            
            if (dom.rememberConsentCb && dom.rememberConsentCb.checked) {
                localStorage.setItem('app_disclaimer_accepted', 'true');
            } else {
                localStorage.removeItem('app_disclaimer_accepted');
            }
            startPlaybackApp();
        });
    }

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
        const skipWarning = localStorage.getItem('app_skip_duplicate_warn') === 'true';
        const hasDup = trackArr.some(track => state.recentTracks.some(t => t.uri === track.uri));
        if (hasDup && !skipWarning) dom.duplicateModal.classList.remove('hidden');
        else finalizeBatchAdd(trackArr);
    });
    dom.dupCancelBtn.addEventListener('click', () => dom.duplicateModal.classList.add('hidden'));
    dom.dupConfirmBtn.addEventListener('click', () => {
        if (dom.skipDuplicateCb.checked) localStorage.setItem('app_skip_duplicate_warn', 'true');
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
    dom.debugToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // 防止冒泡触发全局关闭逻辑
        dom.debugView.classList.toggle('hidden');
        if (!dom.debugView.classList.contains('hidden')) {
            renderDebugTags();
        }
    });
    dom.closeDebugBtn.addEventListener('click', () => {
        dom.debugView.classList.add('hidden');
    });

    // 点击外部关闭调试面板
    document.addEventListener('click', (e) => {
        if (!dom.debugView.classList.contains('hidden') && 
            !dom.debugView.contains(e.target) && 
            !dom.debugToggleBtn.contains(e.target)) {
            dom.debugView.classList.add('hidden');
        }
    });

    if (dom.debugWorkflowSelect) {
        // 同步 UI 初始值
        dom.debugWorkflowSelect.value = state.aiVersion;

        dom.debugWorkflowSelect.addEventListener('change', async (e) => {
            const version = e.target.value;
            state.aiVersion = version;
            console.log(`[Config] AI Engine version changed to: ${version}`);
            
            // 路由处理：根据版本重置对应历史/状态
            if (version === 'v2') {
                const { clearQwenV2History } = await import("./qwen_v2.js");
                clearQwenV2History();
                state.v2Round = 1;
                state.v2CollectedState = {
                    scenario: null,
                    current_emotion: null,
                    target_emotion: null,
                    playlist_length: 6,
                    music_preferences: [],
                    language_preference: []
                };
            } else if (version === 'v1') {
                const { clearQwenV1History } = await import("./qwen_v1.js");
                clearQwenV1History();
            } else if (version === 'v0') {
                const { clearQwenHistory } = await import("./qwen.js");
                clearQwenHistory();
            }

            // 同步 URL (可选，增强体验)
            const newPath = window.location.pathname.replace(/\/(v0|v1|v2)\/?$/, '') + '/' + version + '/';
            if (window.location.pathname !== newPath && !window.location.pathname.includes('localhost')) {
                // 仅在非本地环境或特定路径下尝试同步，防止开发环境问题
                // history.pushState(null, '', newPath); 
            }
        });
    }

    if (dom.debugAiSearch) {
        dom.debugAiSearch.addEventListener('change', (e) => {
            state.enableAiSearch = e.target.checked;
            console.log(`[Config] AI Search set to: ${state.enableAiSearch}`);
        });
    }
    if (dom.debugAiThinking) {
        dom.debugAiThinking.addEventListener('change', (e) => {
            state.enableAiThinking = e.target.checked;
            console.log(`[Config] AI Thinking set to: ${state.enableAiThinking}`);
        });
    }

    // 温度系数滑动选择器事件绑定
    if (dom.tempPhase1) {
        dom.tempPhase1.value = state.qwenTempSettings.phase1;
        dom.tempV1Label.textContent = state.qwenTempSettings.phase1;
        dom.tempPhase1.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            state.qwenTempSettings.phase1 = val;
            dom.tempV1Label.textContent = val;
        });
    }
    if (dom.tempPhase2) {
        dom.tempPhase2.value = state.qwenTempSettings.phase2;
        dom.tempV2Label.textContent = state.qwenTempSettings.phase2;
        dom.tempPhase2.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            state.qwenTempSettings.phase2 = val;
            dom.tempV2Label.textContent = val;
        });
    }
    if (dom.tempPhase3) {
        dom.tempPhase3.value = state.qwenTempSettings.phase3;
        dom.tempV3Label.textContent = state.qwenTempSettings.phase3;
        dom.tempPhase3.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            state.qwenTempSettings.phase3 = val;
            dom.tempV3Label.textContent = val;
        });
    }

    // 环境配置覆盖事件绑定
    if (dom.debugLocalQwenKey) {
        dom.debugLocalQwenKey.value = state.localQwenApiKey;
        dom.debugLocalQwenKey.addEventListener('input', (e) => {
            state.localQwenApiKey = e.target.value.trim();
            localStorage.setItem('app_local_qwen_key', state.localQwenApiKey);
        });
    }
    if (dom.debugCustomCloudflareUrl) {
        dom.debugCustomCloudflareUrl.value = config.cloudflareProxyUrl;
        dom.debugCustomCloudflareUrl.addEventListener('input', (e) => {
            state.customCloudflareUrl = e.target.value.trim();
            localStorage.setItem('app_custom_cloudflare_url', state.customCloudflareUrl);
        });
    }
    if (dom.debugCustomSpotifyClientId) {
        dom.debugCustomSpotifyClientId.value = config.clientId;
        dom.debugCustomSpotifyClientId.addEventListener('input', (e) => {
            state.customSpotifyClientId = e.target.value.trim();
            localStorage.setItem('app_custom_spotify_client_id', state.customSpotifyClientId);
            console.warn("[Config] Spotify Client ID modified. Page reload required for full effect.");
        });
    }

    dom.startListenBtn.addEventListener('click', async () => {
        if (!state.localPlayerReady) return;
        state.isInStartPlaybackFlow = true;
        showGenreView();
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
// --- 路由与版本检测 ---

/**
 * 从 URL 路径检测 AI 版本 (例如 /v1 或 /v2)
 */
function detectVersionFromUrl() {
    const path = window.location.pathname;
    // 使用正则匹配 /v1/ 或 /v1$ 等情况，更严谨
    if (/\/v1(\/|$)/.test(path)) {
        state.aiVersion = 'v1';
    } else if (/\/v2(\/|$)/.test(path)) {
        state.aiVersion = 'v2';
    } else if (/\/v0(\/|$)/.test(path)) {
        state.aiVersion = 'v0';
    }
    console.log(`[Router] Final AI Version for this session: ${state.aiVersion} (Path: ${path})`);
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
        if (success) await checkOnboardingStatus();
        else {
            alert(dict[state.currentLang].authError);
            showLoginView();
        }
        return;
    }

    window.addEventListener('message', async (event) => {
        if (event.origin !== window.location.origin) return;
        if (event.data === 'spotify-login-success') await checkOnboardingStatus();
        else if (event.data === 'spotify-login-error') {
            alert(dict[state.currentLang].authError);
            showLoginView();
        }
    });

    const token = getAccessToken();
    if (token) {
        // 同步工作流模式与高级 AI 选项
        if (dom.debugWorkflowSelect) {
            dom.debugWorkflowSelect.value = state.aiVersion;
            console.log(`[Init] Sync AI UI to version: ${state.aiVersion}`);
        }
        if (dom.debugAiSearch) {
            state.enableAiSearch = dom.debugAiSearch.checked;
            console.log(`[Init] Sync AI Search: ${state.enableAiSearch}`);
        }
        if (dom.debugAiThinking) {
            state.enableAiThinking = dom.debugAiThinking.checked;
            console.log(`[Init] Sync AI Thinking: ${state.enableAiThinking}`);
        }
        if (dom.tempPhase1) {
            state.qwenTempSettings.phase1 = parseFloat(dom.tempPhase1.value);
            dom.tempV1Label.textContent = state.qwenTempSettings.phase1;
        }
        if (dom.tempPhase2) {
            state.qwenTempSettings.phase2 = parseFloat(dom.tempPhase2.value);
            dom.tempV2Label.textContent = state.qwenTempSettings.phase2;
        }
        if (dom.tempPhase3) {
            state.qwenTempSettings.phase3 = parseFloat(dom.tempPhase3.value);
            dom.tempV3Label.textContent = state.qwenTempSettings.phase3;
        }

        // 在检查入站状态前，先尝试并同步渲染 Debug 面板中的用户信息
        try {
            const profile = await getUserProfile();
            renderUserProfile(profile);
        } catch (e) {
            console.error("Debug sync error:", e);
        }
        await checkOnboardingStatus();
    } else {
        showLoginView();
    }
}

// 启动
detectVersionFromUrl(); // 1. 优先检测版本
applyTheme(localStorage.getItem('app_ui_theme') || 'dark');
updateUI(state, dom, { 
    updatePlayModeUI, 
    renderTrackList, 
    updateBatchAddUI,
    renderGenreChips,
    renderScenarioChips,
    renderCurrentEmotionChips,
    renderTargetEmotionChips,
    renderDebugTags // 传给 updateUI
});

// 注册视图跳转 Action 给 AI 聊天组件
registerViewActions({
    showGenreView,
    showScenarioView,
    showCurrentEmotionView,
    showTargetEmotionView,
    showPlaylistLengthView
});

// 绑定状态更新回调，实现 UI 实时同步
state.onV2StateUpdate = () => {
    refreshStateMonitor();
};

initChatWelcomeMonitor(); // 初始化欢迎语的状态栏

bindEvents(); // 2. 绑定事件（此时 state.aiVersion 已经是检测后的值）
init();       // 3. 执行其余初始化
renderDebugTags(); // 脚本加载时也尝试初次渲染
