# AI Music-therapy Chatbot

[中文版](#中文版) | [English Version](#english-version)

---

## 中文版

### 项目简介

本项目是一个基于 Spotify API 构建的 Web 音乐应用。它提供了一个双语交互环境，利用 Spotify Web Playback SDK 实现了独立的浏览器端播放能力。此外，本项目集成了音乐内容搜索、播放列表管理、歌曲顺序拖拽等功能。

### 核心功能

- **身份与授权解耦**: 实现了 App 用户身份（基于邮箱和标签）与 Spotify 账号的完全解耦。支持在保持 Spotify 登录的同时，独立重置或切换 App 内部的用户偏好。
- **环境配置覆盖 (Environmental Overrides)**: 在 Debug 面板中提供了灵活的配置入口，支持实时自定义 Spotify Client ID、Cloudflare Worker URL。
- **本地 Qwen 直连支持**: 允许用户在 Debug 面板输入本地 Qwen API Key。当检测到本地 Key 时，应用将绕过边缘代理，直连 DashScope API，满足开发者调试需求并保证响应速度。
- **国际化 (i18n)**: 深度集成的中英双语系统，支持流派标签、调试面板及入站流程的实时热切换，并针对中文环境进行了视觉精简（移除了冗长的括号注释）。
- **主题化**: 全局深色 (Dark) 和浅色 (Light) 主题，通过 CSS 变量驱动，并在 AI 聊天等沉浸式场景中保持一致性。
- **播放能力管理**: 集成 Web Playback SDK，提供精准的进度控制、多种播放模式，以及强制初始暂停机制以确保纯净的启动体验。
- **基于标签的智能发现引擎**: 
  - **动态策展**: 初始播放列表不再依赖 Spotify 历史记录，而是根据用户选中的多个兴趣标签进行实时并发检索。
  - **随机聚合**: 采用 Fisher-Yates 洗牌算法，将多标签检索结果混合，为用户提供高度个性化的启动队列。
  - **按需加载**: 通过“开始播放”按钮触发即时抓取，避免无效的 API 调用。
- **多版本 AI 疗愈推荐引擎 (Orchestration Framework)**:
  - **统一 AI 服务层 (`ai-service.js`)**: 抽象了底层模型调用逻辑，自动处理直连与代理模式的路由切换，为各版本引擎提供稳健的通信保障。
  - **V2 (Structured) 增强版**: 
    - **多维采集流**: 包含流派、场景、双向情绪及歌单长度的专属采集视图，支持在对话前预设状态。
    - **实时状态监控**: 对话界面下方集成动态监控面板，支持标签点击回溯修改。
    - **“立即推歌” (Recommend Now)**: 监控面板内置一键执行按钮，支持跳过意图判断与冷却期，直接基于当前状态强制生成歌单。
    - **推荐节奏控制**: 引入“冷却期”算法，强制在两次推荐间进行至少 2 轮情感对话（除非用户明确要求），提升交互的自然度。
    - **状态持久化**: 核心偏好标签支持 `localStorage` 记忆，并在 V2 引擎初始化时自动同步。
  - **V1 (Stateless)**: 纯上下文驱动的推理引擎。由 LLM 根据聊天记录自行推断意图并执行三阶段搜索编排。
  - **语言一致性**: 强制要求 AI 的回复语种与用户最近一次输入的语种严格匹配。
- **增强型播放队列管理器**:
  - **动态长度控制**: 支持用户通过滑动条手动设置 1-18 首曲目的生成规模。
  - **重复曲目逻辑**: 借助 `localId` 机制，支持列表中存在多首相同歌曲而互不干扰。
  - **无缝排队 (Gapless)**: 后台静默添加曲目，不中断当前听感。
- **安全性与调试优化**:
  - **灵活的安全模型**: 支持 Cloudflare Edge Proxy 的零密钥暴露模式（Zero-Key Exposure），同时也支持开发者本地 Key 直连。
  - **可视化面板**: 加宽的 Debug 面板支持实时渲染用户兴趣标签及 AI 决策链，并支持“点击外部自动关闭”的便捷交互。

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
10. **`src/ai-service.js`**: 统一 AI 调用入口，负责管理 DashScope SDK 的直连逻辑与 Cloudflare 代理逻辑切换。
11. **`src/qwen_v1.js`**: 无状态推理引擎，根据对话自动生成阶段性搜索关键词。
12. **`src/qwen_v2.js`**: 结构化编排引擎，支持复杂的意图提取、场景锁定与全自动策展。
13. **`worker.js`**: (Cloudflare Worker) 位于全球边缘的代理脚本，负责后端密钥注入与跨域治理。

### 部署指南

本项目由 **前端静态页面 (Vite + GitHub Pages)** 和 **边缘代理服务 (Cloudflare Worker)** 两部分组成。

#### 1. 前端页面部署 (GitHub Pages)
项目配置了 GitHub Actions 自动化工作流。当代码推送到 `main` 分支时，会自动构建并部署到 `gh-pages` 分支。
1. **配置 GitHub Secrets**：
   在 GitHub 仓库的 **Settings -> Secrets and variables -> Actions** 下，添加以下 Repository secrets：
   - `VITE_QWEN_API_KEY`: 您的通义千问 API Key。
2. **启用 GitHub Pages**：
   在仓库的 **Settings -> Pages** 下，将 **Build and deployment -> Source** 设置为 "Deploy from a branch"，并选择 `gh-pages` 分支。
3. **Spotify 开发者配置**：
   在 Spotify Developer Dashboard 中，将您的应用重定向 URI (Redirect URIs) 设置为：
   - 开发环境：`https://127.0.0.1:5173/`
   - 生产环境：`https://<您的GitHub用户名>.github.io/CSCI534-Project/`

#### 2. 边缘代理服务部署 (Cloudflare Worker)
若要使用零密钥暴露模式（Zero-Key Exposure），需部署 Cloudflare Worker：
1. 在 Cloudflare 控制台新建一个 Worker。
2. 将项目根目录下的 `worker.js` 代码复制并粘贴至 Worker 编辑器中。
3. 在 Worker 的 **Settings -> Variables** 下，添加并加密以下环境变量：
   - `QWEN_API_KEY`
4. 部署后，将生成的 Worker URL 配置到前端 Debug 面板中。

---


## English Version

### Project Overview

This project is a Web-based music therapist application built on top of the Spotify API. It features a bilingual interface and utilizes the Spotify Web Playback SDK for independent browser-side playback. The application provides music catalogue searching, playlist management, and drag-and-drop track reordering capabilities.

### Core Features

- **Identity & Auth Decoupling**: Fully separates the App's user identity (Email/Tags) from the Spotify account session.
- **Environmental Overrides**: New UI inputs in the Debug Panel allow real-time customization of Spotify Client ID and Cloudflare Worker URL.
- **Direct-to-API Support**: Enables developers to input a local Qwen API Key, allowing the app to bypass the proxy and communicate directly with DashScope for faster debugging.
- **Tag-Driven Discovery Engine**: Initial playlists are generated on-demand by aggregating top search results across user-selected interest tags.
- **Multi-Version AI Orchestration**:
  - **Unified AI service (`ai-service.js`)**: A central gateway that abstracts API routing (Proxy vs. Direct).
  - **V2 (Structured) Enhanced**: 
    - **Multi-Dimensional Onboarding**: Custom views for Genre, Scenario, Bi-directional Emotions, and Playlist Length.
    - **Real-Time State Monitor**: Integrated dashboard in the chat UI with interactive tags for quick settings adjustment.
    - **Recommend Now**: A dedicated CTA within the monitor to bypass intent/pacing logic and force playlist generation based on the current state.
    - **Recommendation Pacing**: A "Cooling Period" algorithm that enforces at least 2 turns of dialogue between playlists (unless explicitly requested).
    - **State Persistence**: Core preferences are synced with `localStorage` and automatically restored for V2.
  - **Language Consistency**: Ensures AI responses (messages/follow-ups) strictly match the user's latest input language.
- **Enhanced Player Management**:
  - **Dynamic Length Control**: Manual slider for playlist size (1-18 tracks).
- **Improved UX & Debugging**:
  - **Flexible Security**: Supports both Zero-Key Exposure (via proxy) and Developer-Direct modes.
  - **Interactive Debug Panel**: Widened layout with "click-outside-to-close" logic and real-time decision chain rendering.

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
10. **`src/ai-service.js`**: Unified AI gateway handling routing between Direct API and Cloudflare Proxy.
11. **`src/qwen_v1.js`**: Stateless inference logic for context-aware query generation.
12. **`src/qwen_v2.js`**: State-aware orchestration tracking multi-turn user intent.
13. **`worker.js`**: (Cloudflare Worker) Edge proxy for credential injection and CORS governance.

### Deployment Guide

This project consists of two parts: **Frontend Static Site (Vite + GitHub Pages)** and **Edge Proxy Service (Cloudflare Worker)**.

#### 1. Frontend Deployment (GitHub Pages)
The project includes a GitHub Actions workflow. When code is pushed to the `main` branch, it automatically builds and deploys to the `gh-pages` branch.
1. **Configure GitHub Secrets**:
   Under **Settings -> Secrets and variables -> Actions** in your GitHub repository, add the following Repository secrets:
   - `VITE_QWEN_API_KEY`: Your Tongyi Qwen API Key.
2. **Enable GitHub Pages**:
   Under **Settings -> Pages** in your repository, set **Build and deployment -> Source** to "Deploy from a branch", and select the `gh-pages` branch.
3. **Spotify Developer Configuration**:
   In the Spotify Developer Dashboard, configure your app's Redirect URIs:
   - Development: `https://127.0.0.1:5173/`
   - Production: `https://<your-github-username>.github.io/CSCI534-Project/`

#### 2. Edge Proxy Deployment (Cloudflare Worker)
To enable the Zero-Key Exposure mode, deploy the Cloudflare Worker:
1. Create a new Worker in the Cloudflare Dashboard.
2. Copy and paste the code from `worker.js` in the project root into the Worker editor.
3. Under **Settings -> Variables** in the Worker dashboard, add and encrypt the following environment variables:
   - `QWEN_API_KEY`
4. Once deployed, configure the generated Worker URL in the frontend's Debug panel.
