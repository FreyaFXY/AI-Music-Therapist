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
    switchAccount: "账号登出",
    userLogout: "用户登出",
    uiTitle: "智能音乐助手",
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
    aiWelcome: "你好！我是你的 AI 音乐疗愈助手，我会通过旋律陪你走过情绪的起伏。为了更好地为你定制渐进式歌单，能跟我聊聊你现在在哪、心情如何吗？",
    chatPlaceholder: "输入消息...",
    send: "发送",
    debugTitle: "调试面板",
    debugProfile: "Spotify 账号信息",
    debugTags: "选择的兴趣标签",
    noTags: "尚未选择标签",
    debugLLMSettings: "基于 LLM 的推荐设置",
    debugSpotifyClientId: "Spotify Client ID",
    debugQwenApiKey: "Local Qwen API Key",
    debugWorkerUrl: "Cloudflare Worker URL",
    debugQwenKeyPlaceholder: "默认走代理，填写则直连 (注意安全)",
    debugDefaultPlaceholder: "默认使用系统预设",
    // 入站流程
    emailTitle: "用户登录",
    emailLabel: "电子邮箱",
    emailPlaceholder: "您的邮箱地址",
    emailNext: "下一步",
    rememberEmail: "记住我的邮箱地址",
    rememberTags: "在本地记忆我的兴趣偏好",
    genreTitle: "定制您的音乐氛围",
    genreDesc: "选择至少 3 个流派，让我们更懂您的品味",
    genreNext: "下一步",
    genreReturn: "返回",
    genres: {
      "Electronic": "电子", "Rock": "摇滚", "Metal": "金属",
      "Alternative": "另类", "Hip-hop": "嘻哈", "Pop": "流行",
      "Jazz": "爵士", "Folk": "民谣", "Classical": "古典",
      "Lo-fi": "低保真", "Ambient": "氛围音乐", "R&B": "节奏布鲁斯",
      "Soul": "灵魂乐", "Indie": "独立", "Punk": "朋克",
      "Experimental": "先锋/实验", "Soundtrack": "影视原声",
      "Blues": "蓝调", "Country": "乡村"
    },
    genreSkip: "稍后设置",
    disclaimerTitle: "免责声明与隐私告知",
    acceptDisclaimer: "我已阅读并接受上述协议",
    rememberConsent: "记住我的选择",
    startApp: "开始使用",
    scenarioTitle: "您现在在哪里？",
    scenarioDesc: "场景将帮助我们理解您的环境氛围",
    scenarios: {
      "Home": "居家", "Office": "办公室", "Commuting": "通勤中",
      "Gym": "健身房", "Outdoors": "户外", "Cafe": "咖啡馆",
      "Bedtime": "睡前", "Studying": "学习中", "Driving": "驾驶",
      "Yoga/Meditation": "瑜伽/冥想", "Party": "派对/聚会", "Walking": "漫步",
      "Working Out": "运动中", "Cooking": "烹饪", "Gaming": "游戏"
    },
    currentEmotionTitle: "您现在感觉如何？",
    currentEmotionDesc: "了解您的当前状态是疗愈的第一步",
    emotions: {
      "Stress": "压力", "Tired": "疲惫", "Happy": "愉悦",
      "Sad": "忧郁", "Anxious": "焦虑", "Calm": "平静",
      "Angry": "愤怒", "Bored": "无聊", "Lonely": "孤独",
      "Excited": "兴奋", "Peaceful": "宁静", "Frustrated": "挫败",
      "Melancholy": "忧郁/感伤", "Energetic": "精力充沛", "Neutral": "淡然"
    },
    targetEmotionTitle: "您想达到什么状态？",
    targetEmotionDesc: "我们将通过旋律引导您到达这里",
    targets: {
      "Focus": "专注", "Relax": "放松", "Energy": "活力",
      "Healing": "治愈", "Sleep": "助眠", "Joy": "快乐",
      "Inspiration": "灵感", "Confidence": "自信", "Motivation": "动力",
      "Comfort": "慰藉", "Creativity": "创造力", "Euphoria": "欣快",
      "Tranquility": "静谧"
    },
    playlistLengthTitle: "歌单长度",
    playlistLengthDesc: "您想听多少首歌曲？（建议 5-15 首以获得最佳疗愈效果）",
    monitorScenario: "场景",
    monitorCurrentEmotion: "当前情绪",
    monitorTargetEmotion: "目标情绪",
    monitorLength: "长度",
    monitorPref: "偏好",
    disclaimerText: `
      <p>欢迎使用 AI Music-therapy Chatbot。在开始之前，请知悉以下事项：</p>
      <ul>
        <li>您与 AI 的所有对话将被匿名用于分析和模型优化。</li>
        <li>您在应用中选择的音乐偏好标签将被记录。</li>
        <li><b>所有数据（包括邮箱和偏好）仅存储在您的浏览器本地 (localStorage)。</b></li>
        <li>您可以随时通过浏览器设置或调试面板清除这些本地数据。</li>
      </ul>
    `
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
    switchAccount: "Logout Spotify",
    userLogout: "User Logout",
    uiTitle: "AI Music Assistant",
    aiChatTitle: "AI Music Assistant",
    aiWelcome: "Hello! I'm your AI music therapy assistant. I'll guide you through your emotions with melodies. To curate a progressive playlist for you, could you tell me where you are and how you're feeling right now?",
    chatPlaceholder: "Type a message...",
    send: "Send",
    debugTitle: "Debug Panel",
    debugProfile: "Spotify Profile Info",
    debugTags: "Selected Interest Tags",
    noTags: "No tags selected",
    debugLLMSettings: "LLM-Based Recommendation Settings",
    debugSpotifyClientId: "Spotify Client ID",
    debugQwenApiKey: "Local Qwen API Key",
    debugWorkerUrl: "Cloudflare Worker URL",
    debugQwenKeyPlaceholder: "Bypass proxy if filled (Security Risk)",
    debugDefaultPlaceholder: "Using system default",
    // Onboarding
    emailTitle: "User Login",
    emailLabel: "Email Address",
    emailPlaceholder: "example@email.com",
    emailNext: "Next Step",
    rememberEmail: "Remember my email address",
    rememberTags: "Remember my interest tags locally",
    genreTitle: "Pick Your Vibes",
    genreDesc: "Select at least 3 genres to personalize your experience",
    genreNext: "Next",
    genreReturn: "Return",
    genres: {
      "Electronic": "Electronic", "Rock": "Rock", "Metal": "Metal",
      "Alternative": "Alternative", "Hip-hop": "Hip-hop", "Pop": "Pop",
      "Jazz": "Jazz", "Folk": "Folk", "Classical": "Classical",
      "Lo-fi": "Lo-fi", "Ambient": "Ambient", "R&B": "R&B",
      "Soul": "Soul", "Indie": "Indie", "Punk": "Punk",
      "Experimental": "Experimental", "Soundtrack": "Soundtrack",
      "Blues": "Blues", "Country": "Country"
    },
    genreSkip: "Skip for now",
    disclaimerTitle: "Disclaimer & Privacy",
    acceptDisclaimer: "I accept the terms and conditions",
    rememberConsent: "Remember my choice",
    startApp: "Accept and Start",
    scenarioTitle: "Where are you now?",
    scenarioDesc: "Context helps us understand your environment",
    scenarios: {
      "Home": "Home", "Office": "Office", "Commuting": "Commuting",
      "Gym": "Gym", "Outdoors": "Outdoors", "Cafe": "Cafe",
      "Bedtime": "Bedtime", "Studying": "Studying", "Driving": "Driving",
      "Yoga/Meditation": "Yoga/Meditation", "Party": "Party", "Walking": "Walking",
      "Working Out": "Working Out", "Cooking": "Cooking", "Gaming": "Gaming"
    },
    currentEmotionTitle: "How are you feeling?",
    currentEmotionDesc: "Identifying your state is the first step to healing",
    emotions: {
      "Stress": "Stressed", "Tired": "Tired", "Happy": "Happy",
      "Sad": "Sad", "Anxious": "Anxious", "Calm": "Calm",
      "Angry": "Angry", "Bored": "Bored", "Lonely": "Lonely",
      "Excited": "Excited", "Peaceful": "Peaceful", "Frustrated": "Frustrated",
      "Melancholy": "Melancholy", "Energetic": "Energetic", "Neutral": "Neutral"
    },
    targetEmotionTitle: "Where do you want to be?",
    targetEmotionDesc: "We'll guide you there through melodies",
    targets: {
      "Focus": "Focus", "Relax": "Relaxed", "Energy": "Energized",
      "Healing": "Healed", "Sleep": "Sleepy", "Joy": "Joyful",
      "Inspiration": "Inspired", "Confidence": "Confident", "Motivation": "Motivated",
      "Comfort": "Comforted", "Creativity": "Creative", "Euphoria": "Euphoric",
      "Tranquility": "Tranquil"
    },
    playlistLengthTitle: "Playlist Length",
    playlistLengthDesc: "How many songs would you like? (5-15 recommended for best results)",
    monitorScenario: "Scenario",
    monitorCurrentEmotion: "Mood",
    monitorTargetEmotion: "Target",
    monitorLength: "Length",
    monitorPref: "Pref",
    disclaimerText: `
      <p>Welcome to AI Music-therapy Chatbot. Please note the following before we begin:</p>
      <ul>
        <li>Your dialogues with the AI will be used anonymously for analysis and optimization.</li>
        <li>Music preference tags you select will be recorded.</li>
        <li><b>All data (including email and preferences) is stored ONLY in your browser's localStorage.</b></li>
        <li>You can clear this local data at any time via browser settings.</li>
      </ul>
    `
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
  const currentLogoutBtn = dom.logoutBtn || document.getElementById('dynamic-logout-btn');
  if (currentLogoutBtn) currentLogoutBtn.textContent = d.logout;

  if (dom.rewindBtn) dom.rewindBtn.title = d.rewind;
  if (dom.forwardBtn) dom.forwardBtn.title = d.forward;
  if (dom.prevBtn) dom.prevBtn.title = d.prev;
  if (dom.playPauseBtn) dom.playPauseBtn.title = d.playPause;
  if (dom.nextBtn) dom.nextBtn.title = d.next;

  if (dom.themeToggleBtn) dom.themeToggleBtn.title = d.theme;
  if (dom.userLogoutBtn) dom.userLogoutBtn.title = d.userLogout;
  if (dom.uiAcceptDisclaimerLabel || (dom.uiAcceptDisclaimerLabel = document.getElementById('ui-accept-disclaimer-label'))) dom.uiAcceptDisclaimerLabel.textContent = d.acceptDisclaimer;
  if (dom.uiRememberConsentLabel || (dom.uiRememberConsentLabel = document.getElementById('ui-remember-consent-label'))) dom.uiRememberConsentLabel.textContent = d.rememberConsent;
  if (dom.disclaimerAcceptBtn) dom.disclaimerAcceptBtn.textContent = d.startApp;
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
  const welcomeText = document.getElementById('chat-welcome-text');
  if (welcomeText) welcomeText.textContent = d.aiWelcome;
  if (dom.chatInput) dom.chatInput.placeholder = d.chatPlaceholder;
  if (dom.sendChatBtn) dom.sendChatBtn.textContent = d.send;

  // Qwen V2 特定切换 (Debug 面板动态文字)
  const v2ToggleLabel = document.getElementById('debug-v2-toggle-label');
  if (v2ToggleLabel) v2ToggleLabel.textContent = state.currentLang === 'zh' ? '使用 Qwen V2 推荐流程' : 'Use Qwen V2 Workflow';
  
  const replaceAllBtn = document.getElementById('chat-replace-all-btn');
  if (replaceAllBtn) replaceAllBtn.textContent = state.currentLang === 'zh' ? '全选并替换播放列表' : 'Select All & Replace Playlist';

  // Debug 面板双语
  if (dom.uiDebugTitle) dom.uiDebugTitle.textContent = d.debugTitle;
  if (dom.uiDebugProfile) dom.uiDebugProfile.textContent = d.debugProfile;
  if (dom.uiDebugLLMSettings || (dom.uiDebugLLMSettings = document.getElementById('ui-debug-llm-settings'))) dom.uiDebugLLMSettings.textContent = d.debugLLMSettings;

  if (dom.uiDebugTags || (dom.uiDebugTags = document.getElementById('ui-debug-tags'))) dom.uiDebugTags.textContent = d.debugTags;

  if (dom.uiDebugSpotifyIdLabel) dom.uiDebugSpotifyIdLabel.textContent = d.debugSpotifyClientId;
  if (dom.uiDebugQwenKeyLabel) dom.uiDebugQwenKeyLabel.textContent = d.debugQwenApiKey;
  if (dom.uiDebugWorkerUrlLabel) dom.uiDebugWorkerUrlLabel.textContent = d.debugWorkerUrl;

  if (dom.debugLocalQwenKey) dom.debugLocalQwenKey.placeholder = d.debugQwenKeyPlaceholder;
  if (dom.debugCustomCloudflareUrl) dom.debugCustomCloudflareUrl.placeholder = d.debugDefaultPlaceholder;
  if (dom.debugCustomSpotifyClientId) dom.debugCustomSpotifyClientId.placeholder = d.debugDefaultPlaceholder;

  // 入站流程翻译
  if (dom.uiEmailTitle || (dom.uiEmailTitle = document.getElementById('ui-email-title'))) dom.uiEmailTitle.textContent = d.emailTitle;
  if (dom.uiEmailLabel || (dom.uiEmailLabel = document.getElementById('ui-email-label'))) dom.uiEmailLabel.textContent = d.emailLabel;
  if (dom.emailInput) dom.emailInput.placeholder = d.emailPlaceholder;
  if (dom.emailNextBtn) dom.emailNextBtn.textContent = d.emailNext;
  if (dom.uiRememberEmailLabel || (dom.uiRememberEmailLabel = document.getElementById('ui-remember-email-label'))) dom.uiRememberEmailLabel.textContent = d.rememberEmail;
  if (dom.uiRememberTagsLabel || (dom.uiRememberTagsLabel = document.getElementById('ui-remember-tags-label'))) dom.uiRememberTagsLabel.textContent = d.rememberTags;

  if (dom.uiGenreTitle || (dom.uiGenreTitle = document.getElementById('ui-genre-title'))) dom.uiGenreTitle.textContent = d.genreTitle;
  if (dom.uiGenreDesc || (dom.uiGenreDesc = document.getElementById('ui-genre-desc'))) dom.uiGenreDesc.textContent = d.genreDesc;
  if (dom.genreSkipBtn) dom.genreSkipBtn.textContent = d.genreSkip;
  if (callbacks.renderGenreChips) callbacks.renderGenreChips();

  if (dom.uiScenarioTitle || (dom.uiScenarioTitle = document.getElementById('ui-scenario-title'))) dom.uiScenarioTitle.textContent = d.scenarioTitle;
  if (dom.uiScenarioDesc || (dom.uiScenarioDesc = document.getElementById('ui-scenario-desc'))) dom.uiScenarioDesc.textContent = d.scenarioDesc;
  if (dom.scenarioSkipBtn || (dom.scenarioSkipBtn = document.getElementById('scenario-skip-btn'))) dom.scenarioSkipBtn.textContent = d.genreSkip;
  if (callbacks.renderScenarioChips) callbacks.renderScenarioChips();

  if (dom.uiCurrentEmotionTitle || (dom.uiCurrentEmotionTitle = document.getElementById('ui-current-emotion-title'))) dom.uiCurrentEmotionTitle.textContent = d.currentEmotionTitle;
  if (dom.uiCurrentEmotionDesc || (dom.uiCurrentEmotionDesc = document.getElementById('ui-current-emotion-desc'))) dom.uiCurrentEmotionDesc.textContent = d.currentEmotionDesc;
  if (dom.currentEmotionSkipBtn || (dom.currentEmotionSkipBtn = document.getElementById('current-emotion-skip-btn'))) dom.currentEmotionSkipBtn.textContent = d.genreSkip;
  if (callbacks.renderCurrentEmotionChips) callbacks.renderCurrentEmotionChips();

  if (dom.uiTargetEmotionTitle || (dom.uiTargetEmotionTitle = document.getElementById('ui-target-emotion-title'))) dom.uiTargetEmotionTitle.textContent = d.targetEmotionTitle;
  if (dom.uiTargetEmotionDesc || (dom.uiTargetEmotionDesc = document.getElementById('ui-target-emotion-desc'))) dom.uiTargetEmotionDesc.textContent = d.targetEmotionDesc;
  if (dom.targetEmotionSkipBtn || (dom.targetEmotionSkipBtn = document.getElementById('target-emotion-skip-btn'))) dom.targetEmotionSkipBtn.textContent = d.genreSkip;
  if (callbacks.renderTargetEmotionChips) callbacks.renderTargetEmotionChips();

  if (dom.uiPlaylistLengthTitle || (dom.uiPlaylistLengthTitle = document.getElementById('ui-playlist-length-title'))) dom.uiPlaylistLengthTitle.textContent = d.playlistLengthTitle;
  if (dom.uiPlaylistLengthDesc || (dom.uiPlaylistLengthDesc = document.getElementById('ui-playlist-length-desc'))) dom.uiPlaylistLengthDesc.textContent = d.playlistLengthDesc;
  if (dom.playlistLengthSkipBtn || (dom.playlistLengthSkipBtn = document.getElementById('playlist-length-skip-btn'))) dom.playlistLengthSkipBtn.textContent = d.genreSkip;

  // 按钮文本动态更新 (Next vs Return)
  const nextText = state.isInStartPlaybackFlow ? d.genreNext : d.genreReturn;
  if (dom.genreNextBtn) dom.genreNextBtn.textContent = nextText;
  if (dom.scenarioNextBtn || (dom.scenarioNextBtn = document.getElementById('scenario-next-btn'))) dom.scenarioNextBtn.textContent = nextText;
  if (dom.currentEmotionNextBtn || (dom.currentEmotionNextBtn = document.getElementById('current-emotion-next-btn'))) dom.currentEmotionNextBtn.textContent = nextText;
  if (dom.targetEmotionNextBtn || (dom.targetEmotionNextBtn = document.getElementById('target-emotion-next-btn'))) dom.targetEmotionNextBtn.textContent = nextText;
  if (dom.playlistLengthNextBtn || (dom.playlistLengthNextBtn = document.getElementById('playlist-length-next-btn'))) dom.playlistLengthNextBtn.textContent = nextText;

  if (dom.uiDisclaimerTitle || (dom.uiDisclaimerTitle = document.getElementById('ui-disclaimer-title'))) dom.uiDisclaimerTitle.textContent = d.disclaimerTitle;
  if (dom.uiDisclaimerText || (dom.uiDisclaimerText = document.getElementById('ui-disclaimer-text'))) dom.uiDisclaimerText.innerHTML = d.disclaimerText;

  // 触发其他组件重新渲染 (以同步语言环境下的计数器等)
  if (callbacks.updatePlayModeUI) callbacks.updatePlayModeUI();
  if (callbacks.renderTrackList) callbacks.renderTrackList();
  if (callbacks.updateBatchAddUI) callbacks.updateBatchAddUI();
}
