import { config } from './config.js';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';

// PKCE 辅助函数
function generateRandomString(length) {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

async function generateCodeChallenge(codeVerifier) {
  function base64encode(string) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(string)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return base64encode(digest);
}

// 1. 发起登录请求
export async function loginWithSpotify() {
  const codeVerifier = generateRandomString(128);
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  // 保存 state 和 verifier 以便后续验证
  const state = generateRandomString(16);
  localStorage.setItem('app_code_verifier', codeVerifier);
  localStorage.setItem('app_auth_state', state);

  const scope = 'user-read-recently-played streaming user-read-email user-read-private user-modify-playback-state user-top-read user-library-read';

  const args = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    scope: scope,
    redirect_uri: config.redirectUri,
    state: state,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    show_dialog: 'true'
  });

  const width = 450, height = 730;
  const left = (screen.width / 2) - (width / 2);
  const top = (screen.height / 2) - (height / 2);
  
  window.open(
    `${SPOTIFY_AUTH_URL}?${args}`,
    'Spotify Login',
    `menubar=no,location=no,resizable=no,scrollbars=no,status=no,width=${width},height=${height},top=${top},left=${left}`
  );
}

// 2. 处理重定向回调并获取 Access Token
export async function handleRedirectCallback() {
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  const state = urlParams.get('state');

  if (!code) return false;

  const savedState = localStorage.getItem('app_auth_state');
  if (state !== savedState) {
    console.error('State mismatch');
    return false;
  }

  const codeVerifier = localStorage.getItem('app_code_verifier');
  
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    code_verifier: codeVerifier
  });

  try {
    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    localStorage.setItem('app_access_token', data.access_token);
    localStorage.setItem('app_refresh_token', data.refresh_token);
    
    // 生成有效期时间戳
    const expiryTime = Date.now() + data.expires_in * 1000;
    localStorage.setItem('app_token_expiry', expiryTime);

    // 清除地址栏参数，保证留在当前项目子目录下
    window.history.replaceState({}, document.title, window.location.pathname);
    return true;
  } catch (error) {
    console.error('Error fetching token:', error);
    return false;
  }
}

export function getAccessToken() {
  const token = localStorage.getItem('app_access_token');
  const expiry = localStorage.getItem('app_token_expiry');
  
  if (!token || !expiry) return null;
  
  if (new Date().getTime() > parseInt(expiry)) {
    // 应当刷新 Token (此处为简化处理，超时让用户重新登录)
    logout();
    return null;
  }
  return token;
}

export function logout() {
  localStorage.removeItem('app_access_token');
  localStorage.removeItem('app_refresh_token');
  localStorage.removeItem('app_token_expiry');
  localStorage.removeItem('app_code_verifier');
  localStorage.removeItem('app_auth_state');
  
  // 回到当前项目的入口（而非域名根目录）
  window.location.href = window.location.origin + window.location.pathname;
}

export function resetPersonalData() {
  localStorage.removeItem('app_user_email');
  localStorage.removeItem('app_user_tags');
  localStorage.removeItem('app_disclaimer_accepted');
  localStorage.removeItem('app_remember_email'); // 已不再直接使用，但清理下旧数据
  localStorage.removeItem('app_remember_tags'); // 同上
  
  window.location.href = window.location.origin + window.location.pathname;
}
