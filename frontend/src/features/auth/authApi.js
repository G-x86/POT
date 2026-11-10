import { apiRequest } from '../../lib/apiClient.js';

export function login(input) {
  return apiRequest('/auth/login', { method: 'POST', body: input });
}

export function register(input) {
  return apiRequest('/auth/register', { method: 'POST', body: input });
}

export function me(token) {
  return apiRequest('/auth/me', { token });
}

export function logout(token) {
  return apiRequest('/auth/logout', { method: 'POST', token });
}
