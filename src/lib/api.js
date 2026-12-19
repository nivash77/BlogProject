export const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const getToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

export const getStoredUser = () => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('user');
  if (!raw) {
    const username = localStorage.getItem('username');
    return username ? { username } : null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setAuth = ({ token, user }) => {
  if (typeof window === 'undefined') return;
  if (token) localStorage.setItem('token', token);
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
    if (user.username) localStorage.setItem('username', user.username);
  }
  window.dispatchEvent(new Event('auth-change'));
};

export const clearAuth = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('username');
  window.dispatchEvent(new Event('auth-change'));
};

export const authHeaders = (extra = {}) => {
  const token = getToken();
  return {
    ...(extra || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: authHeaders({
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined') {
      clearAuth();
      // Redirect to login for expired/missing sessions.
      if (!window.location.pathname.startsWith('/Login')) {
        window.location.href = '/Login';
      }
    }
    const message = data?.message || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}
