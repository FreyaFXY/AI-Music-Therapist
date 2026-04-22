/**
 * 全局状态管理
 */
export const state = {
    currentUserAvatarUrl: "",
    recentTracks: [],
    localPlayerReady: false,
    progressInterval: null,
    isSeeking: false,
    playMode: 'loop', // 'loop', 'sequence'
    currentLang: 'en',
    currentPlayingUri: null,
    userCountry: 'US',
    prevPos: 0,

    // 用户入站状态
    userEmail: "",
    userTags: [],
    rememberConsent: false,
    isInStartPlaybackFlow: false,

    // 搜索相关状态
    selectedTracksToInject: new Map(), // uri -> track object
    currentSearchLevel: 0, // 0=根表, 1=详情里层
    cachedRootData: [], // 当点击歌手/专辑下钻时，暂存根层的原始数据以便返回
    currentSearchOffset: 0,
    lastSearchQuery: '',
    lastSearchType: '',
    renderedSearchUris: new Set(), // 搜索结果 URI 去重集
    searchResultMap: new Map(), // uri -> track object 缓存，用于全选逻辑

    // 根层状态暂存，用于从下探返回时恢复分页上下文
    rootSearchQuery: '',
    rootSearchType: '',
    rootSearchOffset: 0,
    rootSearchHasMore: false,

    // Qwen V2 推荐流程状态
    // AI 推荐引擎版本切换 (v2: 结构化, v1: 无状态推理, v0: 经典/过时版)
    aiVersion: 'v2',
    enableAiSearch: false, // AI 联网搜索
    enableAiThinking: false, // AI 深度思考
    v2Round: 1,
    v2LastRecomRound: 0, // 记录上一次推荐是在第几轮
    v2CollectedState: {
        scenario: [],
        current_emotion: [],
        target_emotion: [],
        playlist_length: 6,
        music_preferences: [],
        language_preference: []
    },
    // V2 陪伴模式独占状态
    v2CompanionMode: false,
    v2CompanionTurn: 0,
    // AI 生成参数设置
    qwenTempSettings: {
        phase1: 0.7,
        phase2: 0.7,
        phase3: 0.7
    },

    // 环境配置覆盖 (Debug 面板设置)
    localQwenApiKey: localStorage.getItem('app_local_qwen_key') || "",
    customCloudflareUrl: localStorage.getItem('app_custom_cloudflare_url') || "",
    customSpotifyClientId: localStorage.getItem('app_custom_spotify_client_id') || ""
};

/**
 * 递归 Proxy 包装器，用于监控深度对象更新
 */
function createDeepProxy(target, callback) {
    // 首先递归处理已有的属性
    for (let key in target) {
        if (target[key] && typeof target[key] === 'object') {
            target[key] = createDeepProxy(target[key], callback);
        }
    }

    return new Proxy(target, {
        set(obj, prop, value) {
            const oldVal = obj[prop];
            // 如果值没变且不是数组操作，不重复触发
            if (oldVal === value && !Array.isArray(obj)) return true;
            
            // 如果新值是对象或数组，递归包装
            if (value && typeof value === 'object') {
                obj[prop] = createDeepProxy(value, callback);
            } else {
                obj[prop] = value;
            }
            callback(prop, value, obj);
            return true;
        },
        deleteProperty(obj, prop) {
            delete obj[prop];
            callback(prop, undefined, obj);
            return true;
        }
    });
}

// 初始化时对 v2CollectedState 进行包装
state.v2CollectedState = createDeepProxy(state.v2CollectedState, (prop, val, target) => {
    console.log(`%c[v2State Update] %c${prop} ->`, 'color: #1DB954; font-weight: bold;', 'color: #fff;', val);
    console.dir(state.v2CollectedState);
    if (typeof state.onV2StateUpdate === 'function') {
        state.onV2StateUpdate(prop, val);
    }
});

// 图标预设 (搬迁至 state 以便全局复用)
export const icons = {
    playIconSVG: `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>`,
    pauseIconSVG: `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`,
    miniPlayIconSVG: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>`,
    miniPauseIconSVG: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`,
    robotIconSVG: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>`,
    userIconSVG: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    bugIconSVG: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.88 1.88"></path><path d="M14.12 3.88 16 2"></path><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"></path><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"></path><path d="M12 20v-9"></path><path d="M6.53 9C4.6 8.8 3 7.1 3 5"></path><path d="M6 13H2"></path><path d="M3 21c0-2.1 1.7-3.9 3.8-4"></path><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"></path><path d="M18 13h4"></path><path d="M21 21c0-2.1-1.7-3.9-3.8-4"></path></svg>`,
    sparklesIconSVG: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.912 5.813L21 9l-5.813 1.912L12 21l-1.912-5.813L3 15l5.813-1.912z"></path><path d="M5 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"></path><path d="M19 19l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"></path></svg>`
};
