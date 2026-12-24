const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const BACKEND_URL = API_BASE_URL.replace(/\/api$/, '');

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  // Catalogue photos are part of the website (public/catalogue), not the API
  if (path.startsWith('/catalogue/')) return path;
  // Ensure path starts with / if it's relative
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${BACKEND_URL}${normalizedPath}`;
};

let accessToken = localStorage.getItem('aamadmii_access_token') || null;
let onUnauthorized = null;

export function setAccessToken(token) {
  accessToken = token || null;
  if (token) {
    localStorage.setItem('aamadmii_access_token', token);
  } else {
    localStorage.removeItem('aamadmii_access_token');
  }
}

export function hasAccessToken() {
  return Boolean(accessToken);
}

export function registerUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

async function request(path, options = {}, retryOn401 = true) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    // Made here so a retry after a refresh gets the full time again
    ...(options.timeoutMs && { signal: AbortSignal.timeout(options.timeoutMs) }),
  });

  // A 401 from login means wrong credentials, not an expired session
  if (response.status === 401 && retryOn401 && path !== '/auth/login') {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request(path, options, false);
    }
    if (onUnauthorized) onUnauthorized();
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    let msg = payload?.error?.message || payload?.message;
    if (!msg && payload?.errors && Array.isArray(payload.errors) && payload.errors.length > 0) {
      msg = payload.errors[0].msg;
    }
    const error = new Error(msg || 'Request failed');
    // Only set when the API itself answered, so callers can tell a real
    // "not found" from the backend being unreachable
    if (payload) error.status = response.status;
    throw error;
  }

  return payload;
}

// The server rotates the refresh token on every use and ends the session if an
// old one is replayed, so refreshes must never overlap: share one in-flight
// request within this tab, and take a lock so other tabs wait their turn.
let pendingRefresh = null;

// The page waits for the session check, so it must never hang. A request gives
// up first, which frees the lock before the tabs waiting for it give up too.
export const SESSION_TIMEOUT_MS = 8000;
const LOCK_TIMEOUT_MS = 10000;

export function refreshAccessToken() {
  if (!pendingRefresh) {
    const run = navigator.locks
      ? navigator.locks
        .request('aamadmii_refresh', { signal: AbortSignal.timeout(LOCK_TIMEOUT_MS) }, requestNewToken)
        .catch(() => false)
      : requestNewToken();
    pendingRefresh = run.finally(() => { pendingRefresh = null; });
  }
  return pendingRefresh;
}

async function requestNewToken() {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
    if (response.status === 401) setAccessToken(null);
    if (!response.ok) return false;
    const payload = await response.json();
    setAccessToken(payload.token);
    return true;
  } catch {
    return false;
  }
}

// Sends the file itself, so the browser never has to encode it
export async function uploadImage(file) {
  const data = await request('/admin/uploads', {
    method: 'POST',
    body: file,
    headers: { 'Content-Type': file.type },
  });
  return data.url;
}

// Fire and forget: still delivered if the visitor leaves the page
export function sendBeaconJson(path, data) {
  fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => {});
}

export function getRequest(path, options) {
  return request(path, { ...options, method: 'GET' });
}

export function postRequest(path, data) {
  return request(path, { method: 'POST', body: JSON.stringify(data || {}) });
}

export function putRequest(path, data) {
  return request(path, { method: 'PUT', body: JSON.stringify(data || {}) });
}

export function patchRequest(path, data) {
  return request(path, { method: 'PATCH', body: JSON.stringify(data || {}) });
}

export function deleteRequest(path) {
  return request(path, { method: 'DELETE' });
}

export default {
  getAssetUrl,
  setAccessToken,
  registerUnauthorizedHandler,
  refreshAccessToken,
  getRequest,
  postRequest,
  putRequest,
  patchRequest,
  deleteRequest
};
