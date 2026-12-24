import {
  getRequest,
  postRequest,
  setAccessToken,
  hasAccessToken,
  refreshAccessToken,
  registerUnauthorizedHandler,
  SESSION_TIMEOUT_MS,
} from './apiClient';

async function register(name, email, password, roleSecret) {
  const data = await postRequest('/auth/register', { name, email, password, roleSecret });
  setAccessToken(data.token);
  return data.user;
}

async function login(email, password) {
  const data = await postRequest('/auth/login', { email, password });
  setAccessToken(data.token);
  return data.user;
}

async function getMe() {
  // With a stored token, ask directly: the client refreshes only if it expired
  if (!hasAccessToken() && !(await refreshAccessToken())) return null;
  const data = await getRequest('/auth/me', { timeoutMs: SESSION_TIMEOUT_MS });
  return data.user;
}

async function logout() {
  try {
    await postRequest('/auth/logout', {});
  } finally {
    setAccessToken(null);
  }
}

function onUnauthorized(handler) {
  registerUnauthorizedHandler(handler);
}

export { register, login, getMe, logout, onUnauthorized };
