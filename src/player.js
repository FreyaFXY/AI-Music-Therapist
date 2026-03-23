import { getAccessToken } from './auth.js';

let player;
let deviceId;

export function initSpotifyPlayer(onPlayerReady, onStateChange) {
  return new Promise((resolve) => {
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

      // Error handling
      player.addListener('initialization_error', ({ message }) => { console.error(message); });
      player.addListener('authentication_error', ({ message }) => { console.error(message); });
      player.addListener('account_error', ({ message }) => { console.error(message); });
      player.addListener('playback_error', ({ message }) => { console.error(message); });

      // Playback status updates
      player.addListener('player_state_changed', state => {
        if (state) {
           onStateChange(state);
        }
      });

      // Ready
      player.addListener('ready', ({ device_id }) => {
        console.log('Ready with Device ID', device_id);
        deviceId = device_id;
        resolve(device_id);
        if (onPlayerReady) onPlayerReady(device_id);
      });

      // Not Ready
      player.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID has gone offline', device_id);
      });

      // Connect to the player!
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
