/**
 * Sonora FM - Cliente da Spotify Web API (OAuth 2.0 PKCE)
 * Conforme OpenAPI spec: https://developer.spotify.com/reference/web-api/open-api-schema.yaml
 * Nota: Armazena apenas tokens OAuth no navegador; conteúdo da API é mantido apenas em memória.
 */

const SPOTIFY_CLIENT_ID = 'd6000830c0ba4d59aff7ae2ac62ffd31';
const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

// Escopos mínimos necessários para perfil (/me) e biblioteca (/me/library)
const SPOTIFY_SCOPES = 'user-read-private user-library-read user-library-modify';

const STORAGE_KEYS = {
  TOKENS: 'sf_spotify_tokens',
  VERIFIER: 'sf_spotify_pkce_verifier',
  STATE: 'sf_spotify_pkce_state',
  RETURN_TO: 'sf_spotify_return_to'
};

const MAX_RATE_LIMIT_RETRIES = 3;
const BASE_BACKOFF_MS = 1000;

class SpotifyApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'SpotifyApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Determina a Redirect URI permitida (127.0.0.1 local ou HTTPS em produção).
 */
function getRedirectUri() {
  const { protocol, hostname, port, pathname } = window.location;
  if (protocol === 'https:') {
    const baseDir = pathname.substring(0, pathname.lastIndexOf('/') + 1);
    return `${protocol}//${hostname}${port ? `:${port}` : ''}${baseDir}index.html`;
  }
  const activePort = port || '5500';
  if (pathname.includes('/atividade/diaro-musical/')) {
    return `http://127.0.0.1:${activePort}/atividade/diaro-musical/index.html`;
  }
  return `http://127.0.0.1:${activePort}/index.html`;
}

/**
 * Garante que o acesso local não esteja usando localhost (proibido pelo Spotify).
 */
function isInvalidLocalHost() {
  return window.location.hostname === 'localhost';
}

function generateRandomString(length) {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const randomValues = crypto.getRandomValues(new Uint8Array(length));
  let result = '';
  for (let i = 0; i < randomValues.length; i += 1) {
    result += charset[randomValues[i] % charset.length];
  }
  return result;
}

async function sha256(plainText) {
  const data = new TextEncoder().encode(plainText);
  return window.crypto.subtle.digest('SHA-256', data);
}

function base64UrlEncode(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function getStoredTokens() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TOKENS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveTokens(tokenPayload) {
  const existing = getStoredTokens();
  const expiresInSec = Number(tokenPayload.expires_in) || 3600;
  const record = {
    access_token: tokenPayload.access_token,
    refresh_token: tokenPayload.refresh_token || (existing ? existing.refresh_token : null),
    expires_at: Date.now() + expiresInSec * 1000
  };
  localStorage.setItem(STORAGE_KEYS.TOKENS, JSON.stringify(record));
  return record;
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.TOKENS);
  sessionStorage.removeItem(STORAGE_KEYS.VERIFIER);
  sessionStorage.removeItem(STORAGE_KEYS.STATE);
  sessionStorage.removeItem(STORAGE_KEYS.RETURN_TO);
}

function isAuthenticated() {
  const tokens = getStoredTokens();
  return Boolean(tokens && (tokens.access_token || tokens.refresh_token));
}

/**
 * Inicia o fluxo Authorization Code with PKCE redirecionando para o Spotify.
 */
async function startLogin(returnToUrl = null) {
  if (isInvalidLocalHost()) {
    throw new SpotifyApiError(
      400,
      'O Spotify exige http://127.0.0.1 em vez de localhost. Abra o site usando 127.0.0.1.'
    );
  }

  const verifier = generateRandomString(96);
  const challengeBuffer = await sha256(verifier);
  const challenge = base64UrlEncode(challengeBuffer);
  const state = generateRandomString(24);
  const redirectUri = getRedirectUri();

  sessionStorage.setItem(STORAGE_KEYS.VERIFIER, verifier);
  sessionStorage.setItem(STORAGE_KEYS.STATE, state);
  if (returnToUrl) {
    sessionStorage.setItem(STORAGE_KEYS.RETURN_TO, returnToUrl);
  }

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: SPOTIFY_SCOPES,
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge
  });

  window.location.assign(`${SPOTIFY_AUTH_URL}?${params.toString()}`);
}

async function exchangeCodeForToken(code) {
  const verifier = sessionStorage.getItem(STORAGE_KEYS.VERIFIER);
  if (!verifier) {
    throw new SpotifyApiError(
      400,
      'Verificador PKCE ausente. Inicie o login no Spotify novamente.'
    );
  }

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(),
      code_verifier: verifier
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new SpotifyApiError(
      response.status,
      data.error_description || data.error || 'Falha ao obter token do Spotify.'
    );
  }

  sessionStorage.removeItem(STORAGE_KEYS.VERIFIER);
  sessionStorage.removeItem(STORAGE_KEYS.STATE);
  return saveTokens(data);
}

/**
 * Processa o retorno OAuth na URL (?code=...&state=...).
 */
async function handleCallbackIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const error = params.get('error');
  const code = params.get('code');
  const state = params.get('state');

  if (!error && !code) {
    return { handled: false };
  }

  // Limpa os parâmetros sensíveis da barra de endereço imediatamente
  const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
  window.history.replaceState({}, document.title, cleanUrl);

  if (error) {
    clearSession();
    return {
      handled: true,
      error: `Autorização negada ou cancelada pelo Spotify (${error}).`
    };
  }

  const expectedState = sessionStorage.getItem(STORAGE_KEYS.STATE);
  if (!expectedState || state !== expectedState) {
    clearSession();
    return {
      handled: true,
      error: 'Estado OAuth inválido (proteção CSRF). Tente conectar novamente.'
    };
  }

  try {
    await exchangeCodeForToken(code);
    const returnTo = sessionStorage.getItem(STORAGE_KEYS.RETURN_TO);
    sessionStorage.removeItem(STORAGE_KEYS.RETURN_TO);

    if (returnTo && returnTo !== window.location.href && !returnTo.endsWith('login.html')) {
      window.location.assign(returnTo);
      return { handled: true, redirecting: true };
    }
    return { handled: true, success: true };
  } catch (err) {
    clearSession();
    return { handled: true, error: err.message };
  }
}

let refreshPromise = null;

/**
 * Renova o access_token usando refresh_token. Limpa sessão se o refresh expirar.
 */
async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const tokens = getStoredTokens();
    if (!tokens || !tokens.refresh_token) {
      clearSession();
      throw new SpotifyApiError(401, 'Sessão do Spotify expirada. Faça login novamente.');
    }

    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: SPOTIFY_CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token) {
      clearSession();
      throw new SpotifyApiError(
        401,
        data.error_description || 'Refresh token expirado. Autorize o Spotify novamente.'
      );
    }

    return saveTokens(data);
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function getValidAccessToken() {
  const tokens = getStoredTokens();
  if (!tokens || !tokens.access_token) {
    throw new SpotifyApiError(401, 'Conecte sua conta Spotify para acessar este recurso.');
  }
  if (Date.now() >= (tokens.expires_at || 0) - 60000) {
    const refreshed = await refreshAccessToken();
    return refreshed.access_token;
  }
  return tokens.access_token;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function parseSpotifyError(response) {
  const payload = await response.json().catch(() => null);
  const apiMessage =
    payload && payload.error && payload.error.message ? payload.error.message : null;

  const fallbackMessages = {
    400: 'Requisição inválida enviada para a API do Spotify.',
    401: 'Token expirado ou inválido. Conecte o Spotify novamente.',
    403: 'Acesso negado pelo Spotify (verifique os escopos ou se a conta está autorizada no Dashboard).',
    404: 'Recurso não encontrado no catálogo do Spotify.',
    429: 'Limite de requisições da API atingido. Aguarde alguns instantes.'
  };

  return (
    apiMessage ||
    fallbackMessages[response.status] ||
    `Erro HTTP ${response.status} na API do Spotify.`
  );
}

/**
 * Executa requisições autenticadas à Spotify Web API com refresh automático (401)
 * e backoff exponencial respeitando Retry-After (429).
 */
async function apiRequest(path, options = {}, attempt = 0, didRefresh = false) {
  const token = await getValidAccessToken();
  const url = path.startsWith('http') ? path : `${SPOTIFY_API_BASE}${path}`;

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
  } catch {
    throw new SpotifyApiError(
      0,
      'Falha de conexão com a Spotify Web API. Verifique sua internet ou tente novamente.'
    );
  }

  if (response.status === 401 && !didRefresh) {
    await refreshAccessToken();
    return apiRequest(path, options, attempt, true);
  }

  if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
    const retryAfterSec = Number.parseInt(response.headers.get('Retry-After') || '0', 10);
    const exponentialMs = BASE_BACKOFF_MS * Math.pow(2, attempt);
    const waitMs = Math.max(retryAfterSec * 1000, exponentialMs);
    await delay(waitMs);
    return apiRequest(path, options, attempt + 1, didRefresh);
  }

  if (!response.ok) {
    const message = await parseSpotifyError(response);
    if (response.status === 401) {
      clearSession();
    }
    throw new SpotifyApiError(response.status, message);
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  return response.json();
}

/**
 * GET /v1/me — Perfil do usuário autenticado (PrivateUserObject).
 */
async function getCurrentUser() {
  return apiRequest('/me');
}

/**
 * GET /v1/search — Busca faixas e álbuns no catálogo (limit máximo 10 conforme OpenAPI).
 */
async function searchCatalog(query, type = 'track,album', limit = 8) {
  const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 10);
  const params = new URLSearchParams({
    q: query,
    type,
    limit: String(safeLimit)
  });
  return apiRequest(`/search?${params.toString()}`);
}

/**
 * GET /v1/me/library/contains — Verifica se URIs estão na biblioteca do usuário (máx 40 por chamada).
 */
async function checkLibraryContains(uris) {
  if (!uris || uris.length === 0) return [];
  const results = [];
  for (let i = 0; i < uris.length; i += 40) {
    const chunk = uris.slice(i, i + 40);
    const params = new URLSearchParams({ uris: chunk.join(',') });
    const chunkResult = await apiRequest(`/me/library/contains?${params.toString()}`);
    if (Array.isArray(chunkResult)) {
      results.push(...chunkResult);
    }
  }
  return results;
}

/**
 * PUT /v1/me/library — Salva itens (spotify:track:... / spotify:album:...) na biblioteca.
 */
async function saveToLibrary(uris) {
  const list = Array.isArray(uris) ? uris : [uris];
  const params = new URLSearchParams({ uris: list.slice(0, 40).join(',') });
  return apiRequest(`/me/library?${params.toString()}`, { method: 'PUT' });
}

/**
 * DELETE /v1/me/library — Remove itens da biblioteca do usuário.
 */
async function removeFromLibrary(uris) {
  const list = Array.isArray(uris) ? uris : [uris];
  const params = new URLSearchParams({ uris: list.slice(0, 40).join(',') });
  return apiRequest(`/me/library?${params.toString()}`, { method: 'DELETE' });
}

function formatDuration(durationMs) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '--:--';
  const totalSeconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const SonoraSpotify = {
  SpotifyApiError,
  getRedirectUri,
  isInvalidLocalHost,
  isAuthenticated,
  startLogin,
  logout: clearSession,
  handleCallbackIfPresent,
  getCurrentUser,
  searchCatalog,
  checkLibraryContains,
  saveToLibrary,
  removeFromLibrary,
  formatDuration
};

window.SonoraSpotify = SonoraSpotify;
