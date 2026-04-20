/**
 * DOM 元素引用
 */
export const dom = {
    // 基础视图
    appPanel: document.getElementById('app'),
    emailView: document.getElementById('email-view'),
    genreView: document.getElementById('genre-view'),
    scenarioView: document.getElementById('scenario-view'),
    currentEmotionView: document.getElementById('current-emotion-view'),
    targetEmotionView: document.getElementById('target-emotion-view'),
    playlistLengthView: document.getElementById('playlist-length-view'),
    disclaimerView: document.getElementById('disclaimer-view'),
    loginView: document.getElementById('login-view'),
    playerView: document.getElementById('player-view'),
    
    // 输入与操作
    emailInput: document.getElementById('email-input'),
    emailNextBtn: document.getElementById('email-next-btn'),
    rememberEmailCb: document.getElementById('remember-email-cb'),
    genreContainer: document.getElementById('genre-container'),
    genreNextBtn: document.getElementById('genre-next-btn'),
    genreSkipBtn: document.getElementById('genre-skip-btn'),
    scenarioContainer: document.getElementById('scenario-container'),
    scenarioNextBtn: document.getElementById('scenario-next-btn'),
    scenarioSkipBtn: document.getElementById('scenario-skip-btn'),
    currentEmotionContainer: document.getElementById('current-emotion-container'),
    currentEmotionNextBtn: document.getElementById('current-emotion-next-btn'),
    currentEmotionSkipBtn: document.getElementById('current-emotion-skip-btn'),
    targetEmotionContainer: document.getElementById('target-emotion-container'),
    targetEmotionNextBtn: document.getElementById('target-emotion-next-btn'),
    targetEmotionSkipBtn: document.getElementById('target-emotion-skip-btn'),
    playlistLengthSlider: document.getElementById('playlist-length-slider'),
    playlistLengthValue: document.getElementById('playlist-length-value'),
    playlistLengthNextBtn: document.getElementById('playlist-length-next-btn'),
    playlistLengthSkipBtn: document.getElementById('playlist-length-skip-btn'),
    uiGenreTitle: document.getElementById('ui-genre-title'),
    uiGenreDesc: document.getElementById('ui-genre-desc'),
    uiScenarioTitle: document.getElementById('ui-scenario-title'),
    uiScenarioDesc: document.getElementById('ui-scenario-desc'),
    uiCurrentEmotionTitle: document.getElementById('ui-current-emotion-title'),
    uiCurrentEmotionDesc: document.getElementById('ui-current-emotion-desc'),
    uiTargetEmotionTitle: document.getElementById('ui-target-emotion-title'),
    uiTargetEmotionDesc: document.getElementById('ui-target-emotion-desc'),
    uiPlaylistLengthTitle: document.getElementById('ui-playlist-length-title'),
    uiPlaylistLengthDesc: document.getElementById('ui-playlist-length-desc'),
    acceptDisclaimerCb: document.getElementById('accept-disclaimer-cb'),
    rememberConsentCb: document.getElementById('remember-consent-cb'),
    disclaimerAcceptBtn: document.getElementById('disclaimer-accept-btn'),
    uiDisclaimerTitle: document.getElementById('ui-disclaimer-title'),

    loginBtn: document.getElementById('login-btn'),
    // logoutBtn 在 renderUserProfile 中动态生成，不在此预定义
    debugToggleBtn: document.getElementById('debug-toggle-btn'),
    debugView: document.getElementById('debug-view'),
    closeDebugBtn: document.getElementById('close-debug-btn'),
    debugProfileData: document.getElementById('debug-profile-data'),
    uiDebugTags: document.getElementById('ui-debug-tags'),
    debugTagsData: document.getElementById('debug-tags-data'),
    debugRawJson: document.getElementById('debug-raw-json'),
    debugWorkflowSelect: document.getElementById('debug-workflow-select'),
    debugWorkflowLabel: document.getElementById('debug-workflow-label'),
    debugAiSearch: document.getElementById('debug-ai-search'),
    debugAiThinking: document.getElementById('debug-ai-thinking'),
    tempPhase1: document.getElementById('temp-phase1'),
    tempPhase2: document.getElementById('temp-phase2'),
    tempPhase3: document.getElementById('temp-phase3'),
    tempV1Label: document.getElementById('temp-v1-label'),
    tempV2Label: document.getElementById('temp-v2-label'),
    tempV3Label: document.getElementById('temp-v3-label'),
    debugLocalQwenKey: document.getElementById('debug-local-qwen-key'),
    debugCustomCloudflareUrl: document.getElementById('debug-custom-cloudflare-url'),
    debugCustomSpotifyClientId: document.getElementById('debug-custom-spotify-client-id'),
    uiDebugSpotifyIdLabel: document.getElementById('ui-debug-spotify-id-label'),
    uiDebugQwenKeyLabel: document.getElementById('ui-debug-qwen-key-label'),
    uiDebugWorkerUrlLabel: document.getElementById('ui-debug-worker-url-label'),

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
    acceptDisclaimerCb: document.getElementById('accept-disclaimer-cb'),
    rememberConsentCb: document.getElementById('remember-consent-cb'),
    uiAcceptDisclaimerLabel: document.getElementById('ui-accept-disclaimer-label'),
    uiRememberConsentLabel: document.getElementById('ui-remember-consent-label'),
    disclaimerAcceptBtn: document.getElementById('disclaimer-accept-btn'),

    // 顶部控制
    langToggleBtn: document.getElementById('lang-toggle-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    userLogoutBtn: document.getElementById('user-logout-btn'),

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
    uiChatTitle: document.getElementById('ui-chat-title'),
    uiDebugTitle: document.getElementById('ui-debug-title'),
    uiDebugProfile: document.getElementById('ui-debug-profile'),
    uiDebugLLMSettings: document.getElementById('ui-debug-llm-settings')
};
