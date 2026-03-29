import { getAccessToken, logout } from './auth.js';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

async function fetchWebApi(endpoint, method, body) {
  const token = getAccessToken();
  if (!token) return null;

  const options = {
    headers: { 'Authorization': `Bearer ${token}` },
    method,
  };

  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${SPOTIFY_API_BASE}${endpoint}`, options);

  if (res.status === 401) {
    logout();
    return null;
  }

  // 响应解析器：处理 204 无内容或非 JSON 响应
  if (res.status === 204) return null;

  const text = await res.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch (err) {
    // 如果不是有效的 JSON (例如 API 返回了 "OK" 之类的纯文本)，直接返回文本或 null
    return text === "OK" ? null : { error: { message: text } };
  }
}

/**
 * 获取用户最近播放的曲目
 */
export async function getRecentlyPlayed(limit = 10) {
  const data = await fetchWebApi(`/me/player/recently-played?limit=${limit}`, 'GET');
  if (!data || !data.items) return [];

  const tracksMap = new Map();
  data.items.forEach(item => {
    if (!tracksMap.has(item.track.id)) {
      tracksMap.set(item.track.id, item.track);
    }
  });
  return Array.from(tracksMap.values()).slice(0, limit);
}

export async function getUserProfile() {
  return await fetchWebApi('/me', 'GET');
}

export async function playTracks(uris, deviceId = null, offset = null, positionMs = 0) {
  let url = '/me/player/play';
  if (deviceId) url += `?device_id=${deviceId}`;

  const body = { uris };
  if (offset !== null) {
    body.offset = typeof offset === 'number' ? { position: offset } : { uri: offset };
  }
  if (positionMs > 0) body.position_ms = positionMs;

  await fetchWebApi(url, 'PUT', body);
}

/**
 * 在 Spotify 音乐库中搜索单曲或专辑
 */
export async function searchSpotify(query, type = 'track', market = 'US', offset = 0) {
  const q = encodeURIComponent(query);
  const t = encodeURIComponent(type);
  // 加入 market 参数，并增加 offset 支持分页
  return await fetchWebApi(`/search?q=${q}&type=${t}&limit=10&offset=${offset}&market=${market}`, 'GET');
}



export async function getAlbumTracks(albumId) {
  const data = await fetchWebApi(`/albums/${albumId}`, 'GET');
  if (!data || !data.tracks) return [];

  return data.tracks.items.map(t => ({
    ...t,
    album: { name: data.name, images: data.images }
  }));
}

export async function queueTrack(uri, deviceId) {
  await fetchWebApi(`/me/player/queue?uri=${encodeURIComponent(uri)}&device_id=${deviceId}`, 'POST');
}

export async function setRepeatMode(state, deviceId) {
  // 强制使用 ? 拼接，确保简单直接
  await fetchWebApi(`/me/player/repeat?state=${state}&device_id=${deviceId}`, 'PUT');
}

// ==== 新增补充曲目接口 (2026/03) ====

/**
 * 获取用户最常播放的曲目 (Favorites)
 */
export async function getTopTracks(limit = 20) {
  const data = await fetchWebApi(`/me/top/tracks?limit=${limit}&time_range=medium_term`, 'GET');
  return data?.items || [];
}

/**
 * 获取用户收藏的曲目 (Liked Songs)
 */
export async function getLikedTracks(limit = 20) {
  const data = await fetchWebApi(`/me/tracks?limit=${limit}`, 'GET');
  if (!data || !data.items) return [];
  // 返回格式与 track 对象对齐
  return data.items.map(item => item.track);
}

/**
 * 基础搜索接口 (用于彻底兜底)
 */
export async function searchTracks(query, limit = 10) {
  const q = encodeURIComponent(query);
  const data = await fetchWebApi(`/search?q=${q}&type=track&limit=${limit}`, 'GET');
  return data?.tracks?.items || [];
}

export async function setShuffleMode(state, deviceId) {
  await fetchWebApi(`/me/player/shuffle?state=${state}&device_id=${deviceId}`, 'PUT');
}

