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
    rootSearchHasMore: false
};

// 图标预设 (搬迁至 state 以便全局复用)
export const icons = {
    playIconSVG: `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>`,
    pauseIconSVG: `<svg viewBox="0 0 24 24" width="36" height="36" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`,
    miniPlayIconSVG: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>`,
    miniPauseIconSVG: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>`,
    robotIconSVG: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>`
};
