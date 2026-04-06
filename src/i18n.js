/**
 * 国际化多语言字典及 UI 更新逻辑
 */
export const dict = {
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
        uiSearchTitle: "搜索音乐",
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
        dupConfirm: "确认添加",
        noTracksFound: "未找到任何曲目",
        parsingTracks: "解析歌曲中...",
        searchHint: "键入关键词以搜索",
        searchError: "拦截到异常崩溃：",
        aiChatTitle: "AI 音乐助手",
        aiWelcome: "你好！我是你的 AI 音乐疗愈助手。今天有什么可以帮你的吗？",
        chatPlaceholder: "输入消息...",
        send: "发送"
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
        uiSearchTitle: "Search Music",
        authError: "Spotify link establishment failed: Please verify Redirect URI port (5173) or check Console for logs.",
        optTrack: "Tracks",
        optAlbum: "Albums",
        returnSearch: "← Back to Discovery",
        emptySearch: "Type keywords to search tracks or albums",
        selectAll: "Select All",
        batchAdd: "Add",
        dupTitle: "Duplicate Tracks",
        dupDesc: "These tracks are already in your queue. Would you like to add them anyway?",
        skipDup: "Don't warn me again",
        dupCancel: "Keep Original",
        dupConfirm: "Confirm Add",
        noTracksFound: "No tracks found",
        parsingTracks: "Loading tracks...",
        searchHint: "Type keywords to search",
        searchError: "Search Error Caught:",
        aiChatTitle: "AI Music Assistant",
        aiWelcome: "Hello! I'm your AI music therapy assistant. How can I help you today?",
        chatPlaceholder: "Type a message...",
        send: "Send"
    }
};

/**
 * 更新全局 UI 文字 (当切换语言或初始化时调用)
 * @param {object} state 
 * @param {object} dom 
 * @param {object} callbacks 提供 renderTrackList, updatePlayModeUI, updateBatchAddUI 等回调
 */
export function updateUI(state, dom, callbacks = {}) {
    const d = dict[state.currentLang];
    
    if (dom.uiTitle) dom.uiTitle.textContent = d.appTitle;
    if (dom.uiDesc) dom.uiDesc.textContent = d.appDesc;
    if (dom.loginBtn) dom.loginBtn.textContent = d.loginBtn;
    if (dom.startListenBtn) dom.startListenBtn.textContent = d.startListen;
    if (dom.logoutBtn) dom.logoutBtn.textContent = d.logout;
    
    if (dom.rewindBtn) dom.rewindBtn.title = d.rewind;
    if (dom.forwardBtn) dom.forwardBtn.title = d.forward;
    if (dom.prevBtn) dom.prevBtn.title = d.prev;
    if (dom.playPauseBtn) dom.playPauseBtn.title = d.playPause;
    if (dom.nextBtn) dom.nextBtn.title = d.next;
    
    if (dom.themeToggleBtn) dom.themeToggleBtn.title = d.theme;
    if (dom.addTrackBtn) dom.addTrackBtn.title = d.addMusic;
    if (dom.togglePlaylistBtn) dom.togglePlaylistBtn.title = d.toggleList;
    if (dom.uiQueueTitle) dom.uiQueueTitle.textContent = d.playlistTitle;

    // 搜索舱双语
    if (dom.uiSearchTitle) dom.uiSearchTitle.textContent = d.uiSearchTitle;
    if (dom.globalSearchInput) dom.globalSearchInput.placeholder = d.searchPlaceholder;
    if (dom.globalSearchBtn) dom.globalSearchBtn.textContent = d.searchBtn;
    
    const trackOpt = dom.globalSearchType?.querySelector('option[value="track"]');
    const albumOpt = dom.globalSearchType?.querySelector('option[value="album"]');
    if (trackOpt) trackOpt.textContent = d.optTrack;
    if (albumOpt) albumOpt.textContent = d.optAlbum;
    
    if (dom.searchBreadcrumbs) dom.searchBreadcrumbs.innerHTML = d.returnSearch;
    if (dom.selectAllCb) dom.selectAllCb.nextElementSibling.textContent = d.selectAll;

    // 重复防御双语
    if (dom.uiDupTitle) {
        dom.uiDupTitle.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" style="margin-right:8px;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>` + d.dupTitle;
    }
    if (dom.uiDupDesc) dom.uiDupDesc.textContent = d.dupDesc;
    if (dom.skipDuplicateCb) dom.skipDuplicateCb.nextElementSibling.textContent = d.skipDup;
    if (dom.dupCancelBtn) dom.dupCancelBtn.textContent = d.dupCancel;
    if (dom.dupConfirmBtn) dom.dupConfirmBtn.textContent = d.dupConfirm;

    if (dom.langToggleBtn) dom.langToggleBtn.textContent = d.langBtn;

    // 搜索舱初始占位
    if (!state.lastSearchQuery && dom.globalSearchResults) {
        dom.globalSearchResults.innerHTML = `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-secondary); opacity:0.5;">${d.searchHint}</div>`;
    }

    // 初始状态翻译（仅在未开始播放时）
    if (!state.currentPlayingUri) {
        if (dom.userNameEl) dom.userNameEl.textContent = d.userLoading;
        if (dom.nowPlayingTitle) dom.nowPlayingTitle.textContent = d.waitingTrack;
        if (dom.nowPlayingArtist) dom.nowPlayingArtist.textContent = d.waitingArtist;
    }

    if (state.recentTracks.length === 0 && dom.nowPlayingTitle && dom.nowPlayingTitle.textContent !== d.waitingTrack) {
        dom.nowPlayingTitle.textContent = d.emptyQueue;
        dom.nowPlayingArtist.textContent = d.addMusicPls;
    }

    // AI 聊天双语
    if (dom.uiChatTitle) dom.uiChatTitle.textContent = d.aiChatTitle;
    if (dom.chatWelcomeMsg) dom.chatWelcomeMsg.textContent = d.aiWelcome;
    if (dom.chatInput) dom.chatInput.placeholder = d.chatPlaceholder;
    if (dom.sendChatBtn) dom.sendChatBtn.textContent = d.send;

    // 触发其他组件重新渲染 (以同步语言环境下的计数器等)
    if (callbacks.updatePlayModeUI) callbacks.updatePlayModeUI();
    if (callbacks.renderTrackList) callbacks.renderTrackList();
    if (callbacks.updateBatchAddUI) callbacks.updateBatchAddUI();
}
