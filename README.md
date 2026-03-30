# AI Music-therapy Chatbot

[中文版](#中文版) | [English Version](#english-version)

---

## 中文版

### 项目简介

本项目是一个基于 Spotify API 构建的 Web 音乐应用。它提供了一个双语交互环境，利用 Spotify Web Playback SDK 实现了独立的浏览器端播放能力。此外，本项目集成了音乐内容搜索、播放列表管理、歌曲顺序拖拽等功能。

### 核心功能

- **Spotify 账号授权登录**: 采用 OAuth 2.0 PKCE 流程实现纯前端的登录及 Token 管理，并在本地缓存鉴权状态以提供会话保持。
- **国际化 (i18n)**: 内置中英双语切换系统，支持界面文本热切换。
- **主题化**: 提供深色 (Dark) 和浅色 (Light) 界面主题，用户可自由切换。
- **播放能力管理**: 集成 Web Playback SDK 以操控 Spotify 播放器，实现在线推流、播放进度控制及播放模式（单曲循环、列表顺序）修改。
- **双阶段 AI 疗愈推荐引擎**:
  - **意图识别 (Phase 1)**: 智能分析用户情绪，判断是否需要音乐介入。内置“单并发优化”，在非推荐场景下实现毫秒级快速回复。
  - **真实策展 (Phase 2)**: 结合 Spotify 实时搜索结果，由 AI 筛选最契合当前心境的 3 首曲目。
  - **可视化调试**: 提供专用的 Intent Discovery 控制台面板，实时监控 AI 决策链。
- **增强型播放队列管理器**:
  - **重复曲目支持**: 引入 `localId` 唯一标识机制，支持在列表中添加相同的歌曲而不引发逻辑冲突。
  - **无缝排队 (Gapless)**: 集成 `queueTrack` API，实现在不中断当前播放的情况下在后台添加曲目。
  - **交互增强**: 支持拖拽变更顺序、批量添加、以及自动同步云端播放状态。
- **全局安全架构**:
  - **Cloudflare Edge Proxy**: 通过边缘计算节点代理所有 AI 请求，将 `QWEN_API_KEY` 等敏感密钥隔离在服务端，实现前端 **Zero-Key Exposure**（零密钥暴露）。
- **智能曲目补足机制**: 应用启动时自动执行四级逻辑（最近播放 -> 近期最爱 -> 收藏曲目 -> 疗愈系关键词搜索），确保初始播放队列始终保持 10 首曲目。

### 核心模块职责说明

1. **`src/auth.js`**: 处理与 Spotify Auth API 的连接，使用 PKCE 实现安全的授权 Token 交换。
2. **`src/api.js`**: 标准 REST API 调度入口。负责业务端数据的收发（历史轨迹、个人最爱、全局搜索等）。
3. **`src/qwen.js`**: AI 逻辑中枢。负责管理对话历史、实施摘要压缩策略、以及执行高效的推荐指令流。
4. **`worker-proxy.js`**: (Cloudflare Worker) 位于全球边缘的代理脚本，负责后端密钥注入与 CORS 跨域治理。
5. **`src/main.js`**: 核心业务总线。控制界面渲染、AI 聊天交互逻辑、以及本地队列与云端状态的实时同步。

---

## English Version

### Project Overview

This project is a Web-based music application built on top of the Spotify API. It features a bilingual interface and utilizes the Spotify Web Playback SDK for independent browser-side playback. The application provides music catalogue searching, playlist management, and drag-and-drop track reordering capabilities.

### Core Features

- **Spotify Authorization**: Implements the OAuth 2.0 PKCE flow on the client-side for secure login and token management.
- **Bilingual i18n**: Integrated system allowing seamless hot-swapping between English and Chinese layouts.
- **Advanced AI Therapy Engine**:
  - **Intent Detection (Phase 1)**: Analyzes user mood and determines if music intervention is needed. Features "One-Pass" optimization for instant replies in non-recommending turns.
  - **Curator Mode (Phase 2)**: Selects the 3 best-matching tracks from live Spotify search results based on the user's emotional context.
  - **Debug Visibility**: Specialized console logging (`logIntentCheck`) for monitoring AI decision chains.
- **Robust Playlist Orchestration**:
  - **Duplicate Instance Support**: Utilizes `localId` to manage multiple instances of the same track without tracking errors.
  - **Gapless Background Queueing**: Integrates the `queueTrack` API for seamless additions that do not interrupt the current playback.
  - **Interaction Layers**: Full support for drag-and-drop reordering, batch insertion, and real-time cloud synchronization.
- **Enterprise-Grade Security**:
  - **Cloudflare Edge Proxy**: Proxies all AI communications through global edge workers to shield `QWEN_API_KEY` from the browser, achieving **Zero-Key Exposure**.
- **Intelligent Track Supplementation**: Implements a four-tier cascading fallback logic at startup to guarantee a minimum of 10 tracks in the initial queue.

### Architectural Modules Details

1. **`src/auth.js`**: Governs connections to Spotify's Auth API via PKCE.
2. **`src/api.js`**: A unified REST API caller for interacting with Spotify resources and globally indexed searches.
3. **`src/qwen.js`**: The AI Brain. Manages conversation buffers, implements summarization strategies, and executes high-fidelity recommendation flows.
4. **`worker-proxy.js`**: (Cloudflare Worker) An edge-deployed script for secure server-side credential injection and CORS cross-origin management.
5. **`src/main.js`**: The central business logic unit. Manages UI rendering, AI orchestration, and coordinates real-time state synchronization.
