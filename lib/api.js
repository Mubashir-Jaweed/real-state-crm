// Central API Client with JWT Bearer Token & Error Handling
const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    return window.location.origin + '/api';
  }
  return 'http://localhost:3000/api';
};

export const apiFetch = async (endpoint, options = {}) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('crm_token') : null;

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${getBaseUrl()}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (response.status === 401) {
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      localStorage.removeItem('crm_token');
      localStorage.removeItem('crm_user');
      window.location.href = '/login';
    }
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || 'API request failed');
  }

  return data;
};

export const api = {
  // Auth Endpoint
  login: (credentials) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),

  // Generic List with Search, Pagination & Filters
  list: (moduleName, params = {}) => {
    const query = new URLSearchParams();
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        query.append(key, params[key]);
      }
    });
    const queryString = query.toString();
    return apiFetch(`/${moduleName}${queryString ? `?${queryString}` : ''}`);
  },

  // Get Single Record
  getOne: (moduleName, id) => apiFetch(`/${moduleName}/${id}`),

  // Create New Record
  create: (moduleName, payload) => apiFetch(`/${moduleName}`, { method: 'POST', body: JSON.stringify(payload) }),

  // Update Record
  update: (moduleName, id, payload) => apiFetch(`/${moduleName}/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Delete Single Record
  delete: (moduleName, id) => apiFetch(`/${moduleName}/${id}`, { method: 'DELETE' }),

  // Delete All Records
  deleteAll: (moduleName) => apiFetch(`/${moduleName}`, { method: 'DELETE' }),
};