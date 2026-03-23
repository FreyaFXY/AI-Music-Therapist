import { loginWithSpotify, handleRedirectCallback, getAccessToken, logout } from './auth.js';
import { getRecentlyPlayed, getUserProfile, playTracks, searchSpotify, getAlbumTracks, setRepeatMode, setShuffleMode } from './api.js';
import { initSpotifyPlayer, togglePlay, nextTrack, prevTrack, pauseTrack, getDeviceId, seekTo, getPlayerState } from './player.js';

// DOM 元素
const loginView = document.getElementById('login-view');
const playerView = document.getElementById('player-view');
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');

const userNameEl = document.getElementById('user-name');
const userAvatarEl = document.getElementById('user-avatar');

const nowPlayingImg = document.getElementById('now-playing-img');
const nowPlayingTitle = document.getElementById('now-playing-title');
const nowPlayingArtist = document.getElementById('now-playing-artist');
const playingIndicator = document.getElementById('playing-indicator');

const prevBtn = document.getElementById('prev-btn');
const playPauseBtn = document.getElementById('play-pause-btn');
const nextBtn = document.getElementById('next-btn');
const rewindBtn = document.getElementById('rewind-btn');
const forwardBtn = document.getElementById('forward-btn');
const startListenBtn = document.getElementById('start-listen-btn');
const mainControls = document.getElementById('main-controls');
const togglePlaylistBtn = document.getElementById('toggle-playlist-btn');

// 图标预设
const playIconSVG = `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>`;
const pauseIconSVG = `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`;
const appPanel = document.getElementById('app');

const trackListContainer = document.getElementById('track-list');
const trackCountBadge = document.getElementById('track-count');

// 搜索面板舱机制 DOM
const addTrackBtn = document.getElementById('add-track-btn');
const backToPlayerBtn = document.getElementById('back-to-player-btn');
const globalSearchType = document.getElementById('global-search-type');
const globalSearchInput = document.getElementById('global-search-input');
const globalSearchBtn = document.getElementById('global-search-btn');
const globalSearchResults = document.getElementById('global-search-results');
const searchBreadcrumbs = document.getElementById('search-breadcrumbs');

const batchAddContainer = document.getElementById('batch-add-container');
const batchAddBtn = document.getElementById('batch-add-btn');
const selectAllCb = document.getElementById('select-all-cb');

// 重复弹窗拦截 DOM
const duplicateModal = document.getElementById('duplicate-modal');
const skipDuplicateCb = document.getElementById('skip-duplicate-cb');
const dupCancelBtn = document.getElementById('dup-cancel-btn');
const dupConfirmBtn = document.getElementById('dup-confirm-btn');

const playModeBtn = document.getElementById('play-mode-btn');
const modeIconSvg = document.getElementById('mode-icon-svg');
const langToggleBtn = document.getElementById('lang-toggle-btn');

// 进度条 DOM
const progressCurrent = document.getElementById('progress-current');
const progressTotal = document.getElementById('progress-total');
const progressBar = document.getElementById('progress-bar');

// 主题与国际化
const themeToggleBtn = document.getElementById('theme-toggle-btn');

let recentTracks = [];
let localPlayerReady = false;
let progressInterval = null;
let isSeeking = false;
let playMode = 'loop'; // 'loop', 'sequence'
let currentLang = 'en';
let currentPlayingUri = null;
let userCountry = 'US'; // 默认为 US，后续从 profile 动态锚定
let prevPos = 0;

let selectedTracksToInject = new Map(); // uri -> track object
let currentSearchLevel = 0; // 0=根表, 1=详情里层
let cachedRootData = []; // 当点击歌手/专辑下钻时，暂存根层的原始数据以便返回
let currentSearchOffset = 0;
let lastSearchQuery = '';
let lastSearchType = '';
let renderedSearchUris = new Set(); // 搜索结果 URI 去重集
let searchResultMap = new Map(); // uri -> track object 缓存，用于全选逻辑

// 根层状态暂存，用于从下探返回时恢复分页上下文
let rootSearchQuery = '';
let rootSearchType = '';
let rootSearchOffset = 0;
let rootSearchHasMore = false;

const dict = {
    zh: {
        appTitle: "AI Music-therapy Chatbot",
        appDesc: "AI 音乐疗愈聊天机器人",
        loginBtn: "登录 Spotify",
        startListen: "开始播放",
        logout: "退出登录",
        rewind: "后退 15秒",
        forward: "快进 15秒",
        prev: "上一首",
        playPause: "播放/暂停",
        next: "下一首",
        theme: "切换配色主题",
        addMusic: "添加音乐",
        toggleList: "展开/收起播放列表",
        playlistTitle: "播放列表",
        searchPlaceholder: "搜索音乐...",
        searchBtn: "搜索",
        removeTrack: "移除旋律",
        add: "添加",
        noResult: "未找到任何结果",
        emptyQueue: "播放列表已清空",
        addMusicPls: "请添加音乐以开始",
        userLoading: "正在连接Spotify...",
        waitingTrack: "正在加载...",
        waitingArtist: "正在加载...",
        modeLoop: "循环播放",
        modeSeq: "顺序播放",
        langBtn: "English",
        tracksUnit: " 首歌曲",
        loadMore: "加载更多",
        uiSearchTitle: "音乐探索",
        authError: "Spotify 建立链接失败：请核对 Redirect URI 端口 (5173) 或查阅控制台异常记录。",
        optTrack: "单曲搜索",
        optAlbum: "专辑搜索",
        returnSearch: "← 返回主检索",
        emptySearch: "输入关键词，搜索单曲或专辑",
        selectAll: "选择全部",
        batchAdd: "添加",
        dupTitle: "重复曲目",
        dupDesc: "这些曲目已存在于播放列表中，是否继续添加？    ",
        skipDup: "不再提醒",
        dupCancel: "取消",
        dupConfirm: "确认注入",
        noTracksFound: "未找到任何曲目",
        parsingTracks: "解析歌曲中...",
        searchHint: "键入关键词以搜索",
        searchError: "拦截到异常崩溃："
    },
    en: {
        appTitle: "AI Music-therapy Chatbot",
        appDesc: "AI-Powered Music Therapy Solution",
        loginBtn: "Link to Spotify",
        startListen: "Start Playing",
        logout: "Logout",
        rewind: "Rewind 15s",
        forward: "Forward 15s",
        prev: "Previous",
        playPause: "Play/Pause",
        next: "Next",
        theme: "Toggle Spectral Theme",
        addMusic: "Add Music",
        toggleList: "Toggle Playlist",
        playlistTitle: "Playlist",
        searchPlaceholder: "Search music...",
        searchBtn: "Search",
        removeTrack: "Remove Melody",
        add: "Add",
        noResult: "No music found",
        emptyQueue: "Playlist is empty",
        addMusicPls: "Please add music to start",
        userLoading: "Connecting to Spotify...",
        waitingTrack: "Loading...",
        waitingArtist: "Loading...",
        modeLoop: "Loop",
        modeSeq: "Sequence",
        langBtn: "中文",
        tracksUnit: " tracks",
        loadMore: "Explore More",
        uiSearchTitle: "Music Discovery",
        authError: "Spotify link establishment failed: Please verify Redirect URI port (5173) or check Console for logs.",
        optTrack: "Tracks",
        optAlbum: "Albums",
        returnSearch: "← Back to Discovery",
        emptySearch: "Type keywords to search tracks or albums",
        selectAll: "Select All",
        batchAdd: "Add",
        dupTitle: "Sonic Overlap",
        dupDesc: "These melodies are already in your queue. Would you like to add them regardless?",
        skipDup: "Don't warn me again",
        dupCancel: "Keep Original",
        dupConfirm: "Inject Anyway",
        noTracksFound: "No sonic resonance captured",
        parsingTracks: "Parsing sonic tracks...",
        searchHint: "Type keywords to search",
        searchError: "Search Error Caught:"
    }
};

function updateUI() {
    const d = dict[currentLang];
    document.getElementById('ui-title').textContent = d.appTitle;
    document.getElementById('ui-desc').textContent = d.appDesc;
    document.getElementById('login-btn').textContent = d.loginBtn;
    document.getElementById('start-listen-btn').textContent = d.startListen;
    document.getElementById('logout-btn').textContent = d.logout;
    document.getElementById('rewind-btn').title = d.rewind;
    document.getElementById('forward-btn').title = d.forward;
    document.getElementById('prev-btn').title = d.prev;
    document.getElementById('play-pause-btn').title = d.playPause;
    document.getElementById('next-btn').title = d.next;
    document.getElementById('play-mode-btn').title = d.modeLoop; // 初始 title，切换逻辑在 updatePlayModeUI
    document.getElementById('theme-toggle-btn').title = d.theme;
    document.getElementById('add-track-btn').title = d.addMusic;
    document.getElementById('toggle-playlist-btn').title = d.toggleList;

    document.getElementById('ui-queue-title').textContent = d.playlistTitle;

    // 新版搜索舱元素双语热切
    document.getElementById('ui-search-title').textContent = d.uiSearchTitle;
    document.getElementById('global-search-input').placeholder = d.searchPlaceholder;
    document.getElementById('global-search-btn').textContent = d.searchBtn;
    document.querySelector('#global-search-type option[value="track"]').textContent = d.optTrack;
    document.querySelector('#global-search-type option[value="album"]').textContent = d.optAlbum;
    document.getElementById('search-breadcrumbs').innerHTML = d.returnSearch;
    document.getElementById('select-all-cb').nextElementSibling.textContent = d.selectAll;

    // 重复防御拦截罩双语热切
    document.getElementById('ui-dup-title').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" style="margin-right:8px;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>` + d.dupTitle;
    document.getElementById('ui-dup-desc').textContent = d.dupDesc;
    document.getElementById('skip-duplicate-cb').nextElementSibling.textContent = d.skipDup;
    document.getElementById('dup-cancel-btn').textContent = d.dupCancel;
    document.getElementById('dup-confirm-btn').textContent = d.dupConfirm;

    document.getElementById('lang-toggle-btn').textContent = d.langBtn;

    // 同步刷新播放列表计数器单位
    if (trackCountBadge) {
        trackCountBadge.textContent = recentTracks.length + d.tracksUnit;
    }

    // 搜索舱初始占位
    if (!lastSearchQuery) {
        globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">${d.searchHint}</div>`;
    }

    // 初始状态翻译（仅在未开始播放时）
    if (!currentPlayingUri) {
        document.getElementById('user-name').textContent = d.userLoading;
        document.getElementById('now-playing-title').textContent = d.waitingTrack;
        document.getElementById('now-playing-artist').textContent = d.waitingArtist;
    }

    if (recentTracks.length === 0 && nowPlayingTitle.textContent !== d.waitingTrack) {
        nowPlayingTitle.textContent = d.emptyQueue;
        nowPlayingArtist.textContent = d.addMusicPls;
    }

    // 如果有多选按钮展现，及时刷新文本
    updateBatchAddUI();
}

// ============== 搜索巨石舱交互联动初态 ==============
addTrackBtn.addEventListener('click', () => {
    appPanel.classList.add('search-active');
});

backToPlayerBtn.addEventListener('click', () => {
    appPanel.classList.remove('search-active');
    clearBatchSelection(); // 只要退回播放器就自动清空候选池以保清爽
});
// ===============================================

langToggleBtn.addEventListener('click', () => {
    currentLang = currentLang === 'zh' ? 'en' : 'zh';
    updateUI();
    updatePlayModeUI();
    renderTrackList(); // 确保播放列表计数器的单位也同步切换
});

// 绑定登录和登出事件
loginBtn.addEventListener('click', loginWithSpotify);
logoutBtn.addEventListener('click', () => {
    logout();
    showLoginView();
});

// UI 切换
function showLoginView() {
    loginView.classList.add('active');
    loginView.classList.remove('hidden');
    playerView.classList.add('hidden');
    playerView.classList.remove('active');
}

function showPlayerView() {
    loginView.classList.add('hidden');
    loginView.classList.remove('active');
    playerView.classList.add('active');
    playerView.classList.remove('hidden');
}

// 渲染用户信息
function renderUserProfile(profile) {
    if (!profile) return;
    userNameEl.textContent = profile.display_name;
    if (profile.images && profile.images.length > 0) {
        userAvatarEl.src = profile.images[0].url;
    } else {
        // 如果用户没设置头像，使用默认兜底 SVG
        userAvatarEl.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a0a0a0'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z'/%3E%3C/svg%3E";
    }
    userAvatarEl.classList.remove('hidden');
}

// 渲染歌曲列表
function renderTrackList() {
    const d = dict[currentLang];
    trackListContainer.innerHTML = '';
    trackCountBadge.textContent = recentTracks.length + d.tracksUnit;

    recentTracks.forEach((track, index) => {
        const item = document.createElement('div');
        item.className = 'track-item';
        // 当前正播放的高亮标注
        if (track.uri === currentPlayingUri) {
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

        // 添加 HTML5 原生拖拽重排功能
        item.draggable = true;
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index.toString());
            item.style.opacity = "0.5";
        });
        item.addEventListener('dragend', () => {
            item.style.opacity = "1";
        });
        item.addEventListener('dragover', (e) => {
            e.preventDefault(); // 允许放置
            item.style.borderTop = "2px solid var(--accent)";
        });
        item.addEventListener('dragleave', () => {
            item.style.borderTop = "";
        });
        item.addEventListener('drop', async (e) => {
            e.preventDefault();
            item.style.borderTop = "";
            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            if (fromIndex !== index) {
                // 读取当前正在发声的歌曲，防止因为直接依赖 UI 产生延迟
                const state = await getPlayerState();
                const currentUriBeforeDrop = state?.track_window?.current_track?.uri;

                // 执行数组顺序调换
                const movedTrack = recentTracks.splice(fromIndex, 1)[0];
                recentTracks.splice(index, 0, movedTrack);
                renderTrackList(); // 立刻刷新视图

                // 劫持逻辑：如果用户操作物理置换了队列头部（不论是从首位移走还是排到首位），
                // 且新的首位不再是正在播放的那首歌，我们判定用户的意图是“立刻切第一首歌”
                if (recentTracks.length > 0 && currentUriBeforeDrop !== recentTracks[0].uri && (index === 0 || fromIndex === 0)) {
                    await playTracks(recentTracks.map(t => t.uri), getDeviceId());
                } else {
                    // 常规调整，默默深度同步 Spotify 服务端队列，不打断声音
                    await syncQueueToSpotify();
                }
            }
        });

        // 播放某首歌曲
        item.addEventListener('click', async () => {
            if (getDeviceId()) {
                const allUris = recentTracks.map(t => t.uri);
                await playTracks(allUris, getDeviceId(), index);

                startListenBtn.classList.add('hidden');
                mainControls.classList.remove('hidden');
                playingIndicator.classList.remove('hidden');
            }
        });

        // 删除特定歌曲
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation(); // 阻止触发播放事件
            const deletedUri = recentTracks[index].uri;
            recentTracks.splice(index, 1);
            renderTrackList(); // 重新渲染列表以更新编号

            // 立即劫持：如果用户此时删掉的恰好就是正在耳朵里放的这首歌，强制切掉
            const state = await getPlayerState();
            if (state && state.track_window.current_track.uri === deletedUri) {
                if (recentTracks.length === 0) {
                    await pauseTrack();
                    nowPlayingTitle.textContent = dict[currentLang].emptyQueue;
                    nowPlayingArtist.textContent = dict[currentLang].addMusicPls;
                    nowPlayingImg.style.display = 'none';
                } else {
                    nextTrack();
                }
            }
        });

        trackListContainer.appendChild(item);
    });
}

// === 核心：深度接管服务端队列上下文算法 ===
// 使用本地列表覆盖 Spotify 当前所有上下文，并在接缝处利用 offset 和 positionMs 实现无感“偷天换日”
async function syncQueueToSpotify() {
    if (!localPlayerReady || recentTracks.length === 0) return;
    const state = await getPlayerState();
    if (!state) return;
    const currentTrackUri = state.track_window.current_track?.uri;
    const uris = recentTracks.map(t => t.uri);

    // 获取当前在播歌曲在数组里的精准座次，防重复干扰
    const activeIndex = recentTracks.findIndex(t => t.uri === currentTrackUri);
    const offsetParam = activeIndex >= 0 ? activeIndex : currentTrackUri;

    await playTracks(uris, getDeviceId(), offsetParam, state.position);
}

// 辅助函数：毫秒转 mm:ss
function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// 轮询播放进度
function startProgressPoll() {
    if (progressInterval) clearInterval(progressInterval);
    progressInterval = setInterval(async () => {
        if (isSeeking) return; // 用户正在拖拽时不干预组件
        const state = await getPlayerState();
        if (state && !state.paused) {
            updateProgressBarUI(state.position, state.duration);
            prevPos = state.position;
        }
    }, 500);
}

function stopProgressPoll() {
    if (progressInterval) clearInterval(progressInterval);
}

function updateProgressBarUI(position, duration) {
    progressCurrent.textContent = formatTime(position);
    progressTotal.textContent = formatTime(duration);
    progressBar.max = duration;
    progressBar.value = position;

    // 动态渲染进度条填充颜色
    const percent = duration > 0 ? (position / duration) * 100 : 0;
    progressBar.style.background = `linear-gradient(to right, var(--text-primary) ${percent}%, var(--slider-bg) ${percent}%)`;
}

// 播放状态回调处理
function onPlayerStateChange(state) {
    if (!state) return;

    const currentTrack = state.track_window.current_track;
    if (currentTrack) {
        // 核心静默黑名单机制：检查将播放的歌曲是否还活在被我们的列表里
        const stillInList = recentTracks.some(t => t.uri === currentTrack.uri);
        if (!stillInList) {
            if (recentTracks.length === 0) {
                pauseTrack(); // 若列表彻底空了，直接暂停
                nowPlayingTitle.textContent = dict[currentLang].emptyQueue;
                nowPlayingArtist.textContent = dict[currentLang].addMusicPls;
                nowPlayingImg.style.display = 'none';
                return;
            } else {
                nextTrack(); // 只要在黑名单（被踢出列表），无情直接切掉
                return;      // 并拦截后续所有 UI 更新事件，假装它不存在
            }
        }

        // 仅在顺序模式开启出列销毁：这首歌既然播放过，便应剔除
        if (playMode === 'sequence') {
            const currentIndex = recentTracks.findIndex(t => t.uri === currentTrack.uri);
            if (currentIndex > 0) {
                recentTracks.splice(0, currentIndex);
                renderTrackList();
            } else if (currentIndex === 0) {
                // 极简判定：如果在距离尾部不到3秒内变为进度0并暂停，即认定为正常结束
                if (state.paused && state.position === 0 && prevPos >= Math.max(0, state.duration - 3000)) {
                    recentTracks.splice(0, 1);
                    renderTrackList();

                    if (recentTracks.length === 0) {
                        pauseTrack();
                        nowPlayingTitle.textContent = dict[currentLang].emptyQueue;
                        nowPlayingArtist.textContent = dict[currentLang].addMusicPls;
                        nowPlayingImg.style.display = 'none';
                        playingIndicator.classList.add('hidden');
                        playPauseBtn.innerHTML = playIconSVG;

                        prevPos = 0;
                        currentPlayingUri = null;
                        return; // 已经空了，不再往下处理
                    }
                }
            }
        }

        nowPlayingTitle.textContent = currentTrack.name;
        // ... (保持不变)
        nowPlayingArtist.textContent = currentTrack.artists.map(a => a.name).join(', ');
        if (currentTrack.album.images && currentTrack.album.images.length > 0) {
            nowPlayingImg.src = currentTrack.album.images[0].url;
            nowPlayingImg.style.display = 'block';
        }

        // 发现系统切歌则打入高亮重新渲染
        if (currentPlayingUri !== currentTrack.uri) {
            currentPlayingUri = currentTrack.uri;
            renderTrackList();
        }
    }

    updateProgressBarUI(state.position, state.duration);
    prevPos = state.position;

    if (state.paused) {
        playingIndicator.classList.add('hidden');
        playPauseBtn.innerHTML = playIconSVG;
        stopProgressPoll();
    } else {
        playingIndicator.classList.remove('hidden');
        playPauseBtn.innerHTML = pauseIconSVG;
        startProgressPoll();
    }
}

async function startPlaybackApp(autoPlay = false) {
    showPlayerView();

    try {
        const [profile, tracks] = await Promise.all([
            getUserProfile(),
            getRecentlyPlayed(10)
        ]);

        recentTracks = tracks;
        if (profile && profile.country) userCountry = profile.country;
        renderUserProfile(profile);
        renderTrackList(); // 基于内部变量渲染

        if (tracks.length > 0) {
            const firstTrack = tracks[0];
            nowPlayingTitle.textContent = firstTrack.name;
            nowPlayingArtist.textContent = firstTrack.artists.map(a => a.name).join(', ');
            if (firstTrack.album.images[0]) {
                nowPlayingImg.src = firstTrack.album.images[0].url;
            }
        }

        // 初始化 Spotify Web Playback SDK
        await initSpotifyPlayer(async (deviceId) => {
            localPlayerReady = true;
            console.log("Player SDK 已就绪, Device ID:", deviceId);

            // 下发初始播放模式策略
            await applyPlayModeToSpotify();

            if (recentTracks.length > 0) {
                if (autoPlay) {
                    // 全自动静默播放！无需用户再次点击！
                    const uris = recentTracks.map(t => t.uri);
                    console.log('Attempting autoplay without gesture restriction...');
                    playTracks(uris, deviceId).then(() => {
                        startListenBtn.classList.add('hidden');
                        mainControls.classList.remove('hidden');
                    }).catch(err => {
                        console.error('Autoplay failed (maybe gesture expired)', err);
                        startListenBtn.classList.remove('hidden');
                        mainControls.classList.add('hidden');
                    });
                } else {
                    startListenBtn.classList.remove('hidden');
                    mainControls.classList.add('hidden');
                }
            }
        }, onPlayerStateChange);

    } catch (err) {
        console.error("加载数据或初始化播放器失败: ", err);
        showLoginView();
    }
}

// 播放列表侧边栏展开功能
togglePlaylistBtn.addEventListener('click', () => {
    appPanel.classList.toggle('show-playlist');
    togglePlaylistBtn.classList.toggle('active');
});

// ==== 高级探索舱与防重队列注入技术栈 ====

function clearBatchSelection() {
    selectedTracksToInject.clear();
    selectAllCb.checked = false;
    updateBatchAddUI();
}

function updateBatchAddUI() {
    const size = selectedTracksToInject.size;
    if (size > 0) {
        batchAddContainer.classList.remove('hidden');
        batchAddBtn.textContent = `${dict[currentLang].batchAdd} (${size})`;
    } else {
        batchAddContainer.classList.add('hidden');
    }

    // 同步刷新“全选”框状态
    const allCbs = globalSearchResults.querySelectorAll('.track-select-cb');
    if (allCbs.length > 0) {
        selectAllCb.checked = Array.from(allCbs).every(cb => cb.checked);
    } else {
        selectAllCb.checked = false;
    }
}

// 核心全选接驳
selectAllCb.addEventListener('change', () => {
    const isChecked = selectAllCb.checked;
    const allCbs = globalSearchResults.querySelectorAll('.track-select-cb');

    allCbs.forEach(cb => {
        cb.checked = isChecked;
        const uri = cb.value;
        const track = searchResultMap.get(uri);
        if (track) {
            if (isChecked) {
                selectedTracksToInject.set(uri, track);
            } else {
                selectedTracksToInject.delete(uri);
            }
        }
    });
    updateBatchAddUI();
});

async function executeGlobalSearch() {
    const q = globalSearchInput.value.trim();
    if (!q) return;

    globalSearchBtn.textContent = '...';
    try {
        const type = globalSearchType.value;

        // 记录状态以便分页
        lastSearchQuery = q;
        lastSearchType = type;
        currentSearchOffset = 0;

        // 同步存入根层，以备下探后返回
        rootSearchQuery = q;
        rootSearchType = type;
        rootSearchOffset = 0;

        const data = await searchSpotify(q, type, userCountry, currentSearchOffset);

        globalSearchResults.innerHTML = '';
        currentSearchLevel = 0;
        searchBreadcrumbs.classList.add('hidden');
        clearBatchSelection();

        if (!data || data.error) {
            throw new Error(data?.error?.message || "底层连接断路，无数据回流");
        }

        if (type === 'track') {
            cachedRootData = data?.tracks?.items || [];
            rootSearchHasMore = !!data?.tracks?.next;
            renderSearchTracks(cachedRootData, false, rootSearchHasMore);
        } else if (type === 'album') {
            cachedRootData = data?.albums?.items || [];
            rootSearchHasMore = !!data?.albums?.next;
            renderSearchAlbums(cachedRootData, false, rootSearchHasMore);
        }
    } catch (err) {
        console.error(err);
        globalSearchResults.innerHTML = `<div style="color: #ff5252; padding: 20px; font-weight: bold; text-align: center;">${dict[currentLang].searchError}<br><span style="font-size:12px; font-weight:normal; opacity:0.8;">${err.message || String(err)}</span></div>`;
    } finally {
        globalSearchBtn.textContent = dict[currentLang].searchBtn;
    }
}

function addLoadMoreButton() {
    const btn = document.createElement('button');
    btn.id = 'load-more-btn';
    btn.className = 'primary-btn';
    btn.style.width = '100%';
    btn.style.marginTop = '15px';
    btn.style.padding = '12px';
    btn.style.background = 'rgba(29, 185, 84, 0.1)';
    btn.style.border = '2px solid var(--accent)';
    btn.style.color = 'var(--accent)';
    btn.style.borderRadius = '12px';
    btn.style.fontWeight = 'bold';
    btn.style.cursor = 'pointer';
    btn.textContent = dict[currentLang].loadMore;

    btn.addEventListener('click', loadMoreSearch);
    globalSearchResults.appendChild(btn);
}

async function loadMoreSearch() {
    const btn = document.getElementById('load-more-btn');
    if (!btn) return;

    btn.textContent = '...';
    btn.disabled = true;

    try {
        currentSearchOffset += 10;
        const data = await searchSpotify(lastSearchQuery, lastSearchType, userCountry, currentSearchOffset);

        let newItems = [];
        let hasMore = false;
        if (lastSearchType === 'track') {
            newItems = data.tracks?.items || [];
            hasMore = !!data.tracks?.next;
            renderSearchTracks(newItems, true, hasMore);
        } else {
            newItems = data.albums?.items || [];
            hasMore = !!data.albums?.next;
            renderSearchAlbums(newItems, true, hasMore);
        }

        // 如果是在根层加载更多，同步更新缓存及状态以便返回时内容完整
        if (currentSearchLevel === 0) {
            cachedRootData = [...cachedRootData, ...newItems];
            rootSearchHasMore = hasMore;
            rootSearchOffset = currentSearchOffset;
        }
    } catch (err) {
        console.error("加载更多失败:", err);
        btn.textContent = "Fail, Retry?";
        btn.disabled = false;
    }
}

globalSearchBtn.addEventListener('click', executeGlobalSearch);
globalSearchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') executeGlobalSearch();
});

// 重置返回面包屑
searchBreadcrumbs.addEventListener('click', () => {
    currentSearchLevel = 0;
    searchBreadcrumbs.classList.add('hidden');
    clearBatchSelection();

    // 恢复根层搜索状态
    lastSearchQuery = rootSearchQuery;
    lastSearchType = rootSearchType;
    currentSearchOffset = rootSearchOffset;

    const rootType = globalSearchType.value;
    renderSearchAlbums(cachedRootData, false, rootSearchHasMore);
});

// 单曲多选渲染器
function renderSearchTracks(tracks, append = false, hasMore = false) {
    if (!append) {
        globalSearchResults.innerHTML = '';
        renderedSearchUris.clear();
        searchResultMap.clear();
        clearBatchSelection();
    }

    const oldBtn = document.getElementById('load-more-btn');
    if (oldBtn) oldBtn.remove();

    if (!append && tracks.length === 0) {
        globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">${dict[currentLang].noTracksFound}</div>`;
        updateBatchAddUI();
        return;
    }

    tracks.forEach(track => {
        searchResultMap.set(track.uri, track);
        if (renderedSearchUris.has(track.uri)) return;
        renderedSearchUris.add(track.uri);

        const div = document.createElement('div');
        div.className = 'track-item';
        div.style.cursor = 'pointer';
        const imgUrl = track.album?.images?.[0]?.url || '';
        const artists = track.artists.map(a => a.name).join(', ');

        const isSelected = selectedTracksToInject.has(track.uri);

        div.innerHTML = `
             <input type="checkbox" class="track-select-cb" value="${track.uri}" ${isSelected ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: var(--accent); cursor: pointer;" onclick="event.stopPropagation();">
             <img src="${imgUrl}" style="width:44px; height:44px; border-radius:6px; object-fit:cover; box-shadow: 0 4px 6px rgba(0,0,0,0.3);">
             <div class="track-item-info">
                 <strong>${track.name}</strong>
                 <span>${artists}</span>
             </div>
         `;

        const cb = div.querySelector('.track-select-cb');
        div.addEventListener('click', () => {
            cb.checked = !cb.checked;
            cb.dispatchEvent(new Event('change'));
        });

        cb.addEventListener('change', () => {
            if (cb.checked) {
                selectedTracksToInject.set(track.uri, track);
            } else {
                selectedTracksToInject.delete(track.uri);
            }
            updateBatchAddUI();
        });

        globalSearchResults.appendChild(div);
    });

    if (hasMore) {
        addLoadMoreButton();
    }
    updateBatchAddUI();
}

// 歌手下探渲染阵列


// 专辑下探渲染阵列
function renderSearchAlbums(albums, append = false, hasMore = false) {
    if (!append) {
        globalSearchResults.innerHTML = '';
        renderedSearchUris.clear();
    }

    const oldBtn = document.getElementById('load-more-btn');
    if (oldBtn) oldBtn.remove();

    if (!append && albums.length === 0) return;

    albums.forEach(album => {
        if (renderedSearchUris.has(album.uri)) return;
        renderedSearchUris.add(album.uri);

        const div = document.createElement('div');
        div.className = 'track-item';
        div.style.cursor = 'pointer';
        const imgUrl = album.images?.[0]?.url || '';

        div.innerHTML = `
             <img src="${imgUrl}" style="width:48px; height:48px; border-radius:8px; object-fit:cover;">
             <div class="track-item-info">
                 <strong>${album.name}</strong>
                 <span>${album.artists.map(a => a.name).join(', ')} • ${album.release_date?.substring(0, 4) || 'N/A'}</span>
             </div>
             <span style="color:var(--text-secondary); opacity:0.6; font-size:18px;">&rarr;</span>
         `;

        div.addEventListener('click', async () => {
            globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--accent);">${dict[currentLang].parsingTracks}</div>`;
            searchBreadcrumbs.classList.remove('hidden');
            currentSearchLevel = 1;

            const tracks = await getAlbumTracks(album.id);
            renderSearchTracks(tracks);
        });
        globalSearchResults.appendChild(div);
    });

    if (hasMore) {
        addLoadMoreButton();
    }
}

// 批量入队验证枢纽 
batchAddBtn.addEventListener('click', () => {
    if (selectedTracksToInject.size === 0) return;

    const trackArr = Array.from(selectedTracksToInject.values());
    const skipWarning = localStorage.getItem('spotify_skip_duplicate_warn') === 'true';
    const hasDup = trackArr.some(track => recentTracks.some(t => t.uri === track.uri));

    if (hasDup && !skipWarning) {
        duplicateModal.classList.remove('hidden');
    } else {
        finalizeBatchAdd(trackArr);
    }
});

// 验证放行接口
function finalizeBatchAdd(trackArr) {
    // 原位合并至当前播放列表尾部
    trackArr.forEach(t => recentTracks.push(t));
    renderTrackList();
    syncQueueToSpotify();

    // 关闭检索台，安全退回听歌场域
    appPanel.classList.remove('search-active');
    clearBatchSelection();
    globalSearchInput.value = '';
    globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">键入关键词以发掘广袤深邃的 Spotify 宇宙</div>`;
    searchBreadcrumbs.classList.add('hidden');
    currentSearchLevel = 0;
}

dupCancelBtn.addEventListener('click', () => {
    duplicateModal.classList.add('hidden');
});

dupConfirmBtn.addEventListener('click', () => {
    if (skipDuplicateCb.checked) {
        localStorage.setItem('spotify_skip_duplicate_warn', 'true');
    }
    duplicateModal.classList.add('hidden');
    const trackArr = Array.from(selectedTracksToInject.values());
    finalizeBatchAdd(trackArr);
});

// ==== 播放模式控制 ====
const modeLoopSvg = `<polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path>`;
const modeSeqSvg = `<path d="M4 6h16M4 12h16M4 18h11"></path><polyline points="15 15 19 19 23 15"></polyline>`;

async function applyPlayModeToSpotify() {
    if (!localPlayerReady || !getDeviceId()) return;
    try {
        await setShuffleMode('false', getDeviceId());
        if (playMode === 'loop') {
            await setRepeatMode('context', getDeviceId());
        } else if (playMode === 'sequence') {
            await setRepeatMode('off', getDeviceId());
        }
        await syncQueueToSpotify(); // 直接推送全局线性数组
    } catch (e) {
        console.error("Failed to set mode:", e);
    }
}

function updatePlayModeUI() {
    const d = dict[currentLang];
    if (playMode === 'loop') {
        modeIconSvg.innerHTML = modeLoopSvg;
        playModeBtn.title = d.modeLoop;
    } else if (playMode === 'sequence') {
        modeIconSvg.innerHTML = modeSeqSvg;
        playModeBtn.title = d.modeSeq;
    }
}

playModeBtn.addEventListener('click', async () => {
    if (playMode === 'loop') playMode = 'sequence';
    else playMode = 'loop';

    updatePlayModeUI();
    await applyPlayModeToSpotify();
});

// 主题逻辑封装
const sunIcon = `
<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
   <circle cx="12" cy="12" r="5"></circle>
   <line x1="12" y1="1" x2="12" y2="3"></line>
   <line x1="12" y1="21" x2="12" y2="23"></line>
   <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
   <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
   <line x1="1" y1="12" x2="3" y2="12"></line>
   <line x1="21" y1="12" x2="23" y2="12"></line>
   <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
   <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
</svg>`;
const moonIcon = `
<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
</svg>`;

function applyTheme(themeValue) {
    if (themeValue === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        themeToggleBtn.innerHTML = moonIcon; // 白天显示月亮以提示可切换黑夜
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggleBtn.innerHTML = sunIcon;
    }
    localStorage.setItem('spotify_ui_theme', themeValue);
}

// 初始化主题 (默认取黑夜)
const savedTheme = localStorage.getItem('spotify_ui_theme') || 'dark';
applyTheme(savedTheme);

themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
});

// 首次拉起初始化 UI 语言与模式
updateUI();
updatePlayModeUI();

// 核心初始化逻辑
async function init() {
    // 0. 判断自己是否在弹出窗口内运行（即授权回调被塞回到了弹窗）
    if (window.opener && window.location.search.includes('code=')) {
        const success = await handleRedirectCallback();
        if (success) {
            window.opener.postMessage('spotify-login-success', window.location.origin);
        }
        window.close(); // 授权完毕，自我销毁弹窗
        return;
    }

    // 1. 如果是在主窗口误入了 callback (fallback)
    if (window.location.search.includes('code=')) {
        const success = await handleRedirectCallback();
        if (success) {
            await startPlaybackApp(false);
        } else {
            alert(dict[currentLang].authError);
            showLoginView();
        }
        return;
    }

    // 2. 监听来自弹出窗口的成功消息
    window.addEventListener('message', async (event) => {
        if (event.origin !== window.location.origin) return;
        if (event.data === 'spotify-login-success') {
            console.log("Popup login success! Proceeding to auto-play.");
            // 因为是从 click login 进来的流程，此时 user gesture 是生效的
            await startPlaybackApp(true);
        }
    });

    // 3. 原生入口判断：如果已经有 token
    const token = getAccessToken();
    if (token) {
        // 由于是老页面硬刷新进入，没有用户手势，必须由用户主动作一次点击交互才能解锁声音
        await startPlaybackApp(false);
    } else {
        showLoginView();
    }
}

// 进度条拖动逻辑
progressBar.addEventListener('input', () => {
    isSeeking = true;
    progressCurrent.textContent = formatTime(progressBar.value);

    // 拖动时也保持颜色动态变化
    const percent = progressBar.max > 0 ? (progressBar.value / progressBar.max) * 100 : 0;
    progressBar.style.background = `linear-gradient(to right, var(--text-primary) ${percent}%, var(--slider-bg) ${percent}%)`;
});

progressBar.addEventListener('change', async () => {
    const newPosition = parseInt(progressBar.value, 10);

    // 极简拦截：如果用户是在顺序模式只有一首歌时，手动把条拽到了尽头，强制销毁拦截重播
    if (playMode === 'sequence' && recentTracks.length === 1 && newPosition >= progressBar.max - 2000) {
        recentTracks.splice(0, 1);
        renderTrackList();
        await pauseTrack();
        nowPlayingTitle.textContent = dict[currentLang].emptyQueue;
        nowPlayingArtist.textContent = dict[currentLang].addMusicPls;
        nowPlayingImg.style.display = 'none';
        playingIndicator.classList.add('hidden');
        playPauseBtn.innerHTML = playIconSVG;
        currentPlayingUri = null;
        isSeeking = false;
        return;
    }

    await seekTo(newPosition);
    isSeeking = false;
});

// 手动控制按钮事件
startListenBtn.addEventListener('click', async () => {
    if (!localPlayerReady || recentTracks.length === 0) return;
    const uris = recentTracks.map(t => t.uri);
    await playTracks(uris, getDeviceId());

    startListenBtn.classList.add('hidden');
    mainControls.classList.remove('hidden');
});

prevBtn.addEventListener('click', prevTrack);
nextBtn.addEventListener('click', async () => {
    // 保护逻辑：如果是在顺序模式且只剩最后一首歌，点下一首直接按“阅后即焚”销毁处理
    if (playMode === 'sequence' && recentTracks.length === 1) {
        recentTracks.splice(0, 1);
        renderTrackList();
        await pauseTrack();
        nowPlayingTitle.textContent = dict[currentLang].emptyQueue;
        nowPlayingArtist.textContent = dict[currentLang].addMusicPls;
        nowPlayingImg.style.display = 'none';
        playingIndicator.classList.add('hidden');
        playPauseBtn.innerHTML = playIconSVG;
        currentPlayingUri = null;
    } else {
        nextTrack();
    }
});
playPauseBtn.addEventListener('click', togglePlay);

// 快进快退15秒功能
rewindBtn.addEventListener('click', async () => {
    const state = await getPlayerState();
    if (state) await seekTo(Math.max(0, state.position - 15000));
});
forwardBtn.addEventListener('click', async () => {
    const state = await getPlayerState();
    if (state) await seekTo(Math.min(state.duration, state.position + 15000));
});

// 播放列表侧边栏展开功能启动
init();
