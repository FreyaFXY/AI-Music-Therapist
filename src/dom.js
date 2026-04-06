/**
 * DOM 元素引用
 */
export const dom = {
    // 基础视图
    appPanel: document.getElementById('app'),
    loginView: document.getElementById('login-view'),
    playerView: document.getElementById('player-view'),
    loginBtn: document.getElementById('login-btn'),
    logoutBtn: document.getElementById('logout-btn'),

    // 用户信息
    userNameEl: document.getElementById('user-name'),
    userAvatarEl: document.getElementById('user-avatar'),

    // 现在播放信息
    nowPlayingImg: document.getElementById('now-playing-img'),
    nowPlayingTitle: document.getElementById('now-playing-title'),
    nowPlayingArtist: document.getElementById('now-playing-artist'),
    playingIndicator: document.getElementById('playing-indicator'),

    // 主控件
    prevBtn: document.getElementById('prev-btn'),
    playPauseBtn: document.getElementById('play-pause-btn'),
    nextBtn: document.getElementById('next-btn'),
    rewindBtn: document.getElementById('rewind-btn'),
    forwardBtn: document.getElementById('forward-btn'),
    startListenBtn: document.getElementById('start-listen-btn'),
    mainControls: document.getElementById('main-controls'),
    togglePlaylistBtn: document.getElementById('toggle-playlist-btn'),
    playModeBtn: document.getElementById('play-mode-btn'),
    modeIconSvg: document.getElementById('mode-icon-svg'),
    langToggleBtn: document.getElementById('lang-toggle-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),

    // 进度条
    progressCurrent: document.getElementById('progress-current'),
    progressTotal: document.getElementById('progress-total'),
    progressBar: document.getElementById('progress-bar'),

    // 播放队列
    trackListContainer: document.getElementById('track-list'),
    trackCountBadge: document.getElementById('track-count'),

    // 搜索组件
    addTrackBtn: document.getElementById('add-track-btn'),
    backToPlayerBtn: document.getElementById('back-to-player-btn'),
    globalSearchType: document.getElementById('global-search-type'),
    globalSearchInput: document.getElementById('global-search-input'),
    globalSearchBtn: document.getElementById('global-search-btn'),
    globalSearchResults: document.getElementById('global-search-results'),
    searchBreadcrumbs: document.getElementById('search-breadcrumbs'),
    batchAddContainer: document.getElementById('batch-add-container'),
    batchAddBtn: document.getElementById('batch-add-btn'),
    selectAllCb: document.getElementById('select-all-cb'),

    // AI 聊天
    aiChatBtn: document.getElementById('ai-chat-btn'),
    aiChatView: document.getElementById('ai-chat-view'),
    closeChatBtn: document.getElementById('close-chat-btn'),
    chatInput: document.getElementById('chat-input'),
    chatMessages: document.getElementById('chat-messages'),
    sendChatBtn: document.getElementById('send-chat-btn'),
    chatWelcomeMsg: document.getElementById('chat-welcome-msg'),

    // 迷你播放器
    miniCover: document.getElementById('mini-cover'),
    miniTrackTitle: document.getElementById('mini-track-title'),
    miniTrackArtist: document.getElementById('mini-track-artist'),
    miniPlayPauseBtn: document.getElementById('mini-play-pause-btn'),
    miniPrevBtn: document.getElementById('mini-prev-btn'),
    miniNextBtn: document.getElementById('mini-next-btn'),
    miniProgressBar: document.getElementById('mini-progress-bar'),
    miniTimeCurrent: document.getElementById('mini-time-current'),

    // 重复弹窗
    duplicateModal: document.getElementById('duplicate-modal'),
    skipDuplicateCb: document.getElementById('skip-duplicate-cb'),
    dupCancelBtn: document.getElementById('dup-cancel-btn'),
    dupConfirmBtn: document.getElementById('dup-confirm-btn'),

    // 具有翻译需求的 ID
    uiTitle: document.getElementById('ui-title'),
    uiDesc: document.getElementById('ui-desc'),
    uiQueueTitle: document.getElementById('ui-queue-title'),
    uiSearchTitle: document.getElementById('ui-search-title'),
    uiDupTitle: document.getElementById('ui-dup-title'),
    uiDupDesc: document.getElementById('ui-dup-desc'),
    uiChatTitle: document.getElementById('ui-chat-title')
};
