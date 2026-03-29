import { getAccessToken } from './auth.js';

let player;
let deviceId;

export function initSpotifyPlayer(onPlayerReady, onStateChange) {
  return new Promise((resolve) => {
    // 防止 Vite 热更新导致重复注入 SDK 引发 429 state_conflict 反复报错
    if (document.querySelector('script[src="https://sdk.scdn.co/spotify-player.js"]')) {
      if (deviceId) {
        resolve(deviceId);
        if (onPlayerReady) onPlayerReady(deviceId);
      }
      return;
    }

    // 注入 Spotify Web Playback SDK 脚本
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;

    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      const token = getAccessToken();

      player = new Spotify.Player({
        name: 'Web Playback SDK Quick Start Player',
        getOAuthToken: cb => { cb(token); },
        volume: 0.5
      });

      // 错误处理
      player.addListener('initialization_error', ({ message }) => { console.error(message); });
      player.addListener('authentication_error', ({ message }) => { console.error(message); });
      player.addListener('account_error', ({ message }) => { console.error(message); });
      player.addListener('playback_error', ({ message }) => { console.error(message); });

      // 播放状态更新
      player.addListener('player_state_changed', state => {
        if (state) {
          onStateChange(state);
        }
      });

      // 就绪
      player.addListener('ready', ({ device_id }) => {
        console.log('Ready with Device ID', device_id);
        deviceId = device_id;
        resolve(device_id);
        if (onPlayerReady) onPlayerReady(device_id);
      });

      // 未就绪
      player.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID has gone offline', device_id);
      });

      // 连接到播放器！
      player.connect();
    };
  });
}

export function getDeviceId() {
  return deviceId;
}

export function togglePlay() {
  if (player) player.togglePlay();
}

export function nextTrack() {
  if (player) player.nextTrack();
}

export function prevTrack() {
  if (player) player.previousTrack();
}

export async function pauseTrack() {
  if (player) await player.pause();
}

export async function seekTo(position_ms) {
  if (player) await player.seek(position_ms);
}

export async function getPlayerState() {
  if (player) return await player.getCurrentState();
  return null;
}
