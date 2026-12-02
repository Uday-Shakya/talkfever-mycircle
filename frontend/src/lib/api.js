const rawApiUrl = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'
)
  .trim()
  .replace(/\/+$/, '');

const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const TOKEN_STORAGE_KEY = 'my_circle_token';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (_) {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Could not reach the server. Check that the backend API is running.'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errObj = data?.error || {};
    throw new ApiError(
      response.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.message || 'Something went wrong. Please try again.',
      errObj.details || []
    );
  }

  return data;
}

export const api = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),

  searchUsers: ({ q = '', page = 1, limit = 12 } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return request(`/users?${params.toString()}`);
  },
  updateProfile: (payload) =>
    request('/users/me', { method: 'PATCH', body: JSON.stringify(payload) }),

  getCircleOverview: () => request('/circle/overview'),
  getFollowing: (page = 1, limit = 12) =>
    request(`/circle/following?page=${page}&limit=${limit}`),
  getFollowers: (page = 1, limit = 12) =>
    request(`/circle/followers?page=${page}&limit=${limit}`),
  getSentRequests: (page = 1, limit = 12) =>
    request(`/circle/requests/sent?page=${page}&limit=${limit}`),
  getReceivedRequests: (page = 1, limit = 12) =>
    request(`/circle/requests/received?page=${page}&limit=${limit}`),

  addConnection: (targetUserId) =>
    request('/connections', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),
  circleBack: (targetUserId) =>
    request('/connections/circle-back', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),
  acceptRequest: (connectionId) =>
    request(`/connections/${connectionId}/accept`, { method: 'POST' }),
  rejectRequest: (connectionId) =>
    request(`/connections/${connectionId}/reject`, { method: 'POST' }),
  cancelRequest: (connectionId) =>
    request(`/connections/${connectionId}/cancel`, { method: 'POST' }),
  removeConnection: (connectionId) =>
    request(`/connections/${connectionId}`, { method: 'DELETE' }),

  getBlockedUsers: () => request('/blocks'),
  blockUser: (targetUserId) =>
    request('/blocks', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),
  unblockUser: (targetUserId) =>
    request(`/blocks/${targetUserId}`, { method: 'DELETE' }),

  getActivity: (page = 1, limit = 15) =>
    request(`/activity?page=${page}&limit=${limit}`),
};
