const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function getToken() {
  try {
    return localStorage.getItem('sms_storm_token');
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token ?? getToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach simulation server. Ensure the backend API is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data.error || `Request failed with status ${res.status}`,
      res.status,
      data.code || 'API_ERROR',
      data.details
    );
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),
  dashboard: () => request('/api/dashboard'),

  // Auth
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Simulations
  listSimulations: (limit = 25) => request(`/api/simulations?limit=${limit}`),
  getSimulation: (id) => request(`/api/simulations/${id}`),
  recentMessages: (limit = 60) => request(`/api/simulations/messages/recent?limit=${limit}`),
  createSimulation: (payload) => request('/api/simulations', { method: 'POST', body: payload }),
  sendBatch: (id, payload) =>
    request(`/api/simulations/${id}/batch`, { method: 'POST', body: payload }),
  updateSimulationState: (id, payload) =>
    request(`/api/simulations/${id}/state`, { method: 'PATCH', body: payload }),

  // Templates
  listTemplates: (category = 'all') =>
    request(`/api/templates?category=${encodeURIComponent(category)}`),
  randomSample: () => request('/api/templates/random-sample'),
  createTemplate: (payload) => request('/api/templates', { method: 'POST', body: payload }),
  deleteTemplate: (id) => request(`/api/templates/${id}`, { method: 'DELETE' }),

  // Analytics
  analytics: (range = 'all') => request(`/api/analytics?range=${encodeURIComponent(range)}`),

  // Admin
  adminOverview: () => request('/api/admin/overview'),
  adminStopSession: (id) => request(`/api/admin/sessions/${id}/stop`, { method: 'PATCH' }),
  adminDeleteSession: (id) => request(`/api/admin/sessions/${id}`, { method: 'DELETE' }),
  adminClearHistory: () => request('/api/admin/history/clear', { method: 'POST' }),
  adminLogs: (severity = 'all') =>
    request(`/api/admin/logs?severity=${encodeURIComponent(severity)}`),
  adminCreateUser: (payload) => request('/api/admin/users', { method: 'POST', body: payload }),
  adminUpdateUser: (id, payload) =>
    request(`/api/admin/users/${id}`, { method: 'PATCH', body: payload }),
  adminDeleteUser: (id) => request(`/api/admin/users/${id}`, { method: 'DELETE' }),
  adminUpdateSettings: (payload) =>
    request('/api/admin/settings', { method: 'PATCH', body: payload }),
};
