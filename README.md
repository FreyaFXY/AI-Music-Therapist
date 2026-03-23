# Lumina Therapy - AI Music-therapy Chatbot 🎵

[English](#english) | [中文](#中文)

---

<a name="english"></a>
## English Description

**Lumina Therapy** is a premium, web-based music exploration and playback application designed with a **Music-therapy Chatbot** positioning. It leverages the Spotify Web API and Web Playback SDK to provide a curated, immersive, and bilingual (CN/EN) therapeutic music experience.

### ✨ Key Features & Implementation
| Feature | Description | Implementation File |
| :--- | :--- | :--- |
| **Ayu Theme & Glassmorphism** | Solid Ayu Dark/Light backgrounds with 20px blur glass panels. | [style.css](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/style.css) |
| **Bilingual Support (i18n)** | 100% dictionary-driven UI (CN/EN toggle). | `dict` in [src/main.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/main.js) |
| **Spotify Auth** | Implicit Grant flow for secure user authentication. | [src/auth.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/auth.js) |
| **Advanced Music Search** | Paginated (Load More) search for tracks and albums. | `searchSpotify` in [src/api.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/api.js) |
| **Smart Playlist** | Drag-and-drop reordering, batch add with duplicate detection. | `renderTrackList` in [src/main.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/main.js) |
| **Web Playback Control** | High-fidelity control including 15s seek, volume, and play modes. | [src/player.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/player.js) |

### 🚀 Getting Started

#### 1. Prerequisites
- **Node.js** (v18+)
- **Spotify Premium Account** (Required for Web Playback SDK audio output)
- **Spotify Developer App**: Create one at [developer.spotify.com](https://developer.spotify.com/dashboard).
    - Set Redirect URI to: `http://127.0.0.1:5173/`

#### 2. Installation
```bash
# Clone the repository
git clone git@github.com:LaGrange151235/CSCI534-Project.git
cd CSCI534-Project

# Install dependencies
npm install
```

#### 3. Execution & Debugging
```bash
# Start development server
npm run dev
```
Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) in your browser.
- **Debugging**: Check the Browser Console (F12) for detailed Spotify SDK logs and API response catches.

---

<a name="中文"></a>
## 中文说明

**Lumina Therapy** 是一款定位于 **「音乐疗愈聊天机器人」** 的高级 Web 音乐应用。它深度集成了 Spotify 生态，旨在通过沉浸式的视觉交互与精准的音乐捕捉，为用户提供双语环境下的心灵慰藉体验。

### ✨ 核心功能与实现位置
| 功能模块 | 描述 | 对应文件 |
| :--- | :--- | :--- |
| **Ayu 配色与磨砂玻璃** | 采用 Ayu 纯色背景配合 20px 模糊度的毛玻璃面板。 | [style.css](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/style.css) |
| **全链路双语 (i18n)** | UI 文本 100% 字典化，支持中英一键切换。 | [src/main.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/main.js) 中的 `dict` 对象 |
| **Spotify 授权** | 基于 Implicit Grant 流程的安全登录与 Token 管理。 | [src/auth.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/auth.js) |
| **深度音乐检索** | 支持单曲/专辑分页搜索（加载更多）与下钻探索。 | [src/api.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/api.js) |
| **智能播放列表** | 支持拖拽重排、重复歌曲拦截及批量添加。 | [src/main.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/main.js) 中的列表逻辑 |
| **播放 SDK 控制** | 实现 15秒快进/快退、音量控制及多种播放模式。 | [src/player.js](file:///C:/Users/zhang/Develop/CSCI534/CSCI534-Project/src/player.js) |

### 🚀 快速开始

#### 1. 环境准备
- **Node.js**: 建议 v18 及以上版本。
- **Spotify Premium**: 音频播放功能需要 Spotify 高级会员账号。
- **Spotify 开发者应用**: 请在 [Spotify Dashboard](https://developer.spotify.com/dashboard) 创建应用。
    - **Redirect URI** 必须配置为: `http://127.0.0.1:5173/`

#### 2. 安装步骤
```bash
# 克隆仓库
git clone git@github.com:LaGrange151235/CSCI534-Project.git
cd CSCI534-Project

# 安装依赖
npm install
```

#### 3. 运行与调试
```bash
# 启动开发服务器
npm run dev
```
访问浏览器：[http://127.0.0.1:5173/](http://127.0.0.1:5173/)
- **调试指引**: F12 打开控制台可查阅 SDK 的连接状态、API 拦截器输出及双语字典的实时切换日志。

---
*Lumina Therapy - Healing your soul through every beat.*
