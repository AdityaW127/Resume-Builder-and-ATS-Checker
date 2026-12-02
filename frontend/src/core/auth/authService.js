import apiClient from '../api/apiClient';

export const login = (email, password) => apiClient.post('/auth/login', { email, password }).then((r) => r.data);
export const register = (payload) => apiClient.post('/auth/register', payload).then((r) => r.data);
export const fetchMe = () => apiClient.get('/auth/me').then((r) => r.data);
