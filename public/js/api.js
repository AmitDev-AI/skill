// Tiny fetch wrapper: JSON in, JSON out, clear errors.
async function request(path, { method = 'GET', body } = {}) {
  const options = {
    method,
    credentials: 'same-origin',
    headers: {},
  };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error('Could not reach the server. Is it still running?');
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error((data && data.error) || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  me: () => request('/me'),
  signup: (payload) => request('/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/login', { method: 'POST', body: payload }),
  logout: () => request('/logout', { method: 'POST', body: {} }),

  updateProfile: (payload) => request('/profile', { method: 'PUT', body: payload }),
  search: (skill) => request(`/search?skill=${encodeURIComponent(skill)}`),
  matches: () => request('/matches'),

  requests: () => request('/requests'),
  sendRequest: (payload) => request('/requests', { method: 'POST', body: payload }),
  actOnRequest: (id, action) => request(`/requests/${id}`, { method: 'PATCH', body: { action } }),
};
