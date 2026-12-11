const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:5000/api' : '');

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function apiRequest(path, { method = 'GET', role = 'admin', actor, body } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      0,
      'API_BASE_URL_NOT_CONFIGURED',
      'NEXT_PUBLIC_API_BASE_URL environment variable is missing.'
    );
  }

  const headers = {
    'x-role': role,
    'x-actor': actor || (role === 'admin' ? 'admin-ops-lead' : 'client-host-1'),
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch (networkError) {
    throw new ApiError(
      0,
      'NETWORK_UNREACHABLE',
      'Unable to reach GoPratle Operations API. Ensure the backend server is running.',
      networkError.message
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON responses (e.g., 502 gateway errors) fall back to HTTP status message below.
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const errorPayload = payload?.error || {};
    throw new ApiError(
      response.status,
      errorPayload.code || 'API_ERROR',
      errorPayload.message || `Request failed with status ${response.status}.`,
      errorPayload.details || null
    );
  }

  return payload;
}

export const gopratleApi = {
  getHealth: () => apiRequest('/health'),

  listRequirements: ({ role, status, city, search, page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', status);
    if (city) params.set('city', city);
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return apiRequest(`/requirements?${params.toString()}`, { role });
  },

  getRequirement: (id, { role } = {}) =>
    apiRequest(`/requirements/${id}`, { role }),

  getProposals: (id, { role } = {}) =>
    apiRequest(`/requirements/${id}/proposals`, { role }),

  getHistory: (id, { role } = {}) =>
    apiRequest(`/requirements/${id}/history`, { role }),

  cancelBooking: (bookingId, { reason, role }) =>
    apiRequest(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
      role,
      body: { reason },
    }),

  requestCancellation: (bookingId, { reason, role }) =>
    apiRequest(`/bookings/${bookingId}/request-cancellation`, {
      method: 'POST',
      role,
      body: { reason },
    }),

  reassignRequirement: (requirementId, { proposalId, reason, role }) =>
    apiRequest(`/requirements/${requirementId}/reassign`, {
      method: 'POST',
      role,
      body: { proposalId, reason },
    }),

  getAuditLogs: ({ role, page = 1, limit = 25, action } = {}) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (action && action !== 'ALL') params.set('action', action);
    return apiRequest(`/admin/audit-logs?${params.toString()}`, { role });
  },
};
