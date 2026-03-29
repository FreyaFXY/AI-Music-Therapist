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
- **搜索与数据检索**:
  - 提供单曲和专辑级别的全局搜索。
  - 支持查看专辑包含的独立音轨。
  - 增量数据拉取与列表分页。
- **播放队列管理器**:
  - 本地队列与云端上下文数据同步算法。
  - 支持拖拽变更播放顺序。
  - 支持向播放列表批量添加歌曲，并自带本地排重拦截功能。

### 核心模块职责说明

1. **`src/auth.js` (身份验证系统)**: 处理与 Spotify Auth API 的连接，使用 PKCE (Proof Key for Code Exchange) 生成本地挑战字来交换安全的授权 Token，并在超时前负责鉴权刷新处理。
2. **`src/api.js` (网络请求核心)**: 标准 REST API 调度入口。负责业务端数据的收发（拉取历史曲目、搜索指令、云端队列下放等），并集中处理了 `204 No Content` 异常及其余未登录(401)请求。
3. **`src/player.js` (底层播放器挂载组件)**: 承载 Spotify 原生的播放 SDK 连接，将基础 Web API（如 `seekTo`, `nextTrack`）打包后返回至主线程，并订阅推流状态更新事件。
4. **`src/main.js` (UI 视图与总线控制)**: 控制界面的显示层叠切换、响应用户的双向绑定行为、以及进行队列同步检测（保证客户端列表的增删逻辑准确反射在播放输出端）。

### 本地部署

1. 安装 [Node.js](https://nodejs.org/) (建议版本 v16+)。
2. 安装依赖：
   ```bash
   npm install
   ```
3. 启动开发服务器：
   ```bash
   npm run dev
   ```
   *注意: OAuth Redirect URI 在代码中预设为 `http://127.0.0.1:5173/`。如果您的启动端口发生了变化，请在 Spotify Developer Dashboard 中同步修改 Callback URL。*

---

## English Version

### Project Overview

This project is a Web-based music application built on top of the Spotify API. It features a bilingual interface and utilizes the Spotify Web Playback SDK for independent browser-side playback. The application provides music catalogue searching, playlist management, and drag-and-drop track reordering capabilities.

### Core Features

- **Spotify Authorization**: Implements the OAuth 2.0 PKCE flow on the client-side for secure login and token management, caching authentication states locally.
- **Internationalization (i18n)**: Contains an integrated bilingual system allowing hot-swapping between English and Chinese UI copies.
- **Theming**: Supports Dark and Light themes with seamless transitioning.
- **Playback Management**: Integrates the Web Playback SDK to maneuver playback states natively, granting control over play, pause, seeking, and playback modes (looping, sequential).
- **Search & Discovery**:
  - Direct searching for individual tracks and albums.
  - Drill-down exploration for album track lists.
  - Supported incremental logic (Load More) and pagination.
- **Queue Manager**:
  - Real-time sequence synchronization between local states and Spotify's cloud contexts.
  - Drag-and-drop support to re-sequence tracks.
  - Batch insertion feature with localized duplicate-track detection protocols.

### Architectural Modules Details

1. **`src/auth.js` (Authentication Module)**: Governs connections to Spotify's Auth API. Uses PKCE (Proof Key for Code Exchange) to retrieve tokens securely without exposing client secrets and handles session renewals automatically.
2. **`src/api.js` (Data Operations Layer)**: A unified REST API caller for interacting with Spotify resources. Pre-validates status errors (e.g., handles raw `204 No Content` anomalies gracefully) and encapsulates the endpoints functionality.
3. **`src/player.js` (SDK Bridging Interface)**: Orchestrates the initialization mechanics of the 3rd party Spotify JS SDK and encapsulates high-level playback triggers. It proxies system update emitters back to the UI presentation bus.
4. **`src/main.js` (DOM & Event Bus)**: The central business logic unit. Controls active viewport toggling, registers human interaction payloads, maps bilingual strings, and coordinates local queue synchronization logic to ensure reliable cloud-end sonic output.

### Local Development

1. Ensure [Node.js](https://nodejs.org/) (v16+ recommended) is installed.
2. Install necessary dependencies from the root directory:
   ```bash
   npm install
   ```
3. Start the dev server in watch-mode:
   ```bash
   npm run dev
   ```
   *Note: The configured OAuth Redirect URI is `http://127.0.0.1:5173/` by default. Should your exposed port change, please appropriately update the Callback URL records on your Spotify Developer Dashboard instance.*
