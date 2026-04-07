# AI Music-therapy Chatbot

[中文版](#中文版) | [English Version](#english-version)

---

## 中文版

### 项目简介

本项目是一个基于 Spotify API 构建的 Web 音乐应用。它提供了一个双语交互环境，利用 Spotify Web Playback SDK 实现了独立的浏览器端播放能力。此外，本项目集成了音乐内容搜索、播放列表管理、歌曲顺序拖拽等功能。

### 核心功能

- **身份与授权解耦**: 实现了 App 用户身份（基于邮箱和标签）与 Spotify 账号的完全解耦。支持在保持 Spotify 登录的同时，独立重置或切换 App 内部的用户偏好。
- **国际化 (i18n)**: 深度集成的中英双语系统，支持流派标签、调试面板及入站流程的实时热切换，并针对中文环境进行了视觉精简（移除了冗长的括号注释）。
- **主题化**: 全局深色 (Dark) 和浅色 (Light) 主题，通过 CSS 变量驱动，并在 AI 聊天等沉浸式场景中保持一致性。
- **播放能力管理**: 集成 Web Playback SDK，提供精准的进度控制、多种播放模式，以及强制初始暂停机制以确保纯净的启动体验。
- **基于标签的智能发现引擎**: 
  - **动态策展**: 初始播放列表不再依赖 Spotify 历史记录，而是根据用户选中的多个兴趣标签进行实时并发检索。
  - **随机聚合**: 采用 Fisher-Yates 洗牌算法，将多标签检索结果混合，为用户提供高度个性化的启动队列。
  - **按需加载**: 通过“开始播放”按钮触发即时抓取，避免无效的 API 调用。
- **多版本 AI 疗愈推荐引擎 (Orchestration Framework)**:
  - **V2 (Structured)**: 有状态、多轮对话的结构化引擎。通过维护一个 `collected_state` 来精准追踪用户的场景、当前情绪、目标情绪及曲目偏好。包含意图识别、三阶段搜索 (Match/Transition/Target) 及全自动策展逻辑。
  - **V1 (Stateless)**: 纯上下文驱动的推理引擎。不依赖显式状态机，由 LLM 根据聊天记录自行推断意图并执行三阶段搜索编排。
  - **V0 (Classic)**: 经典单阶段语义搜索引擎，作为性能对比基准。
  - **交互增强**: 为 V1 和 V2 提供统一的“全选并替换播放列表”功能，支持用户瞬间体验 AI 生成的情绪流转。
- **增强型播放队列管理器**:
  - **重复曲目逻辑**: 借助 `localId` 机制，支持列表中存在多首相同歌曲而互不干扰。
  - **无缝排队 (Gapless)**: 后台静默添加曲目，不中断当前听感。
- **全局安全与调试**:
  - **Zero-Key Exposure**: 通过 Cloudflare Edge Proxy 隔离所有敏感 API 密钥。
  - **可视化调试**: 实时在 Debug 面板中渲染当前用户选中的兴趣标签及 AI 决策链。

### 核心模块职责说明

1. **`src/auth.js`**: 处理与 Spotify Auth API 的连接，使用 PKCE 实现安全的授权 Token 交换。
2. **`src/api.js`**: 标准 REST API 调度入口，负责搜索、播放列表同步及用户元数据获取。
3. **`src/state.js`**: 统一管理全量应用状态（如播放队列、搜索结果缓存、当前语言）以及预设 SVG 图标库。
4. **`src/dom.js`**: 集中管理所有 DOM 元素引用，确保跨模块调用的性能与一致性。
5. **`src/i18n.js`**: 国际化核心，包含中英双语字典及界面文本热更新逻辑。
6. **`src/ui-player.js`**: 播放器交互逻辑，实现播放列表渲染、进度条同步及实时拖拽重排功能。
7. **`src/ui-chat.js`**: AI 聊天交互模块，封装消息气泡渲染、打字效果提示及曲目推荐卡片逻辑。
8. **`src/ui-search.js`**: 全局搜索管理，通过二级检索能力实现对曲目、专辑、艺术家的精准查询与批量添加逻辑。
9. **`src/main.js`**: 应用入口总线，负责全局初始化、路由视图切换以及各模块间的事件协调绑定。
10. **`src/qwen.js`**: 经典 V0 逻辑。支持原始单阶段语义搜索与摘要策略。
11. **`src/qwen_v1.js`**: 无状态推理逻辑。结合上下文实现自动搜索词生成。
12. **`src/qwen_v2.js`**: 高级结构化逻辑。管理多轮状态机、场景锁定及全自动策展。
13. **`src/gemini.js`**: 备选 AI 管道。
11. **`worker-proxy.js`**: (Cloudflare Worker) 位于全球边缘的代理脚本，负责后端密钥注入与 CORS 跨域治理。

---

## English Version

### Project Overview

This project is a Web-based music application built on top of the Spotify API. It features a bilingual interface and utilizes the Spotify Web Playback SDK for independent browser-side playback. The application provides music catalogue searching, playlist management, and drag-and-drop track reordering capabilities.

### Core Features

- **Identity & Auth Decoupling**: Fully separates the App's user identity (Email/Tags) from the Spotify account session. Allows users to reset local preferences without affecting their Spotify login status.
- **Bilingual i18n**: Deeply integrated system for hot-swapping between English and Chinese, sanitized for visual clarity in the Chinese UI by trimming redundant parenthetical explanations.
- **Tag-Driven Discovery Engine**:
  - **Dynamic Curation**: Initial playlists are no longer constrained by Spotify history; they are generated on-demand by aggregating top search results across multiple user-selected interest tags.
  - **Randomized Aggregation**: Implements the Fisher-Yates shuffle algorithm to mix multi-genre results for a fresh start every time.
  - **On-Demand Loading**: Fetching logic is deferred to the "Start Playing" button interaction to optimize API usage.
- **Multi-Version AI Therapy Orchestration**:
  - **V2 (Structured)**: State-aware, multi-turn engine tracking user scenario, current/target emotions, and music preferences via a centralized `collected_state`. Features 3-stage search (Match/Transition/Target) and automated curation.
  - **V1 (Stateless)**: Pure context-driven inference engine that derives user intent and scenarios directly from chat history without an explicit state machine.
  - **V0 (Classic)**: Single-stage legacy semantic search, kept as a performance baseline.
  - **UX Features**: Universal "Select All & Replace Playlist" capability for V1 and V2, enabling instant playback of AI-generated emotional flows.
- **Robust Playlist Orchestration**:
  - **Local Persistence**: Uses `localId` to support duplicate track instances within the same queue.
  - **Gapless Queuing**: Silently adds tracks in the background using the `queueTrack` API.
- **Enterprise-Grade Security & Debugging**:
  - **Cloudflare Edge Proxy**: Securely shields `QWEN_API_KEY` and other credentials via edge-side injection (**Zero-Key Exposure**).
  - **Debug Visibility**: Offers real-time monitoring of selected interest tags and AI decision chains via the Debug Side Panel.

### Architectural Modules Details

1. **`src/auth.js`**: Governs connections to Spotify's Auth API via PKCE.
2. **`src/api.js`**: A unified REST API caller for search, queue synchronization, and user metadata.
3. **`src/state.js`**: Centralized state management (queue, search cache, current locale) and SVG icon presets.
4. **`src/dom.js`**: Centralized DOM reference registry for consistent cross-module access.
5. **`src/i18n.js`**: Internationalization engine containing bilingual dictionaries and UI hot-swapping logic.
6. **`src/ui-player.js`**: Player UX logic, governing list rendering, progress tracking, and drag-and-drop reordering.
7. **`src/ui-chat.js`**: AI Chat interface module, managing message bubbles, typing indicators, and recommendation cards.
8. **`src/ui-search.js`**: Global search manager, implementing multi-level retrieval and batch track insertion.
9. **`src/main.js`**: Application entry point. Orchestrates initialization, view state transitions, and event binding.
10. **`src/qwen.js`**: Legacy V0 logic. Handles basic semantic search and history summarization.
11. **`src/qwen_v1.js`**: Stateless inference logic. Generates search queries based on raw chat context.
12. **`src/qwen_v2.js`**: Advanced structured logic. Manages multi-round state machines, scenario-locking, and automated curation.
13. **`src/gemini.js`**: Alternative AI pipeline.
11. **`worker-proxy.js`**: (Cloudflare Worker) Edge-deployed script for secure credential injection and CORS management.
