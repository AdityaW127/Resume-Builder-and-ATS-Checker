import axios from 'axios';

export const TOKEN_KEY = 'token';

const apiClient = axios.create({ baseURL: '/api/v1' });

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url ?? '';
    const isAuthCall = url.startsWith('/auth/login') || url.startsWith('/auth/register');
    if (err.response?.status === 401 && !isAuthCall) {
      // token missing/expired: drop it and send the user to the login page
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
    }
    return Promise.reject(err);
  },
);

/** Turns any axios/network error into a readable string (backend shape: { message: string | string[] }). */
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (!err.response) return err.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : err.message || fallback;
  const msg = err.response.data?.message;
  if (Array.isArray(msg)) return msg.join(' · ');
  if (typeof msg === 'string' && msg) return msg;
  return fallback;
}

/** Same as getErrorMessage, but for requests made with responseType: 'blob' (error body arrives as a Blob). */
export async function getBlobErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      const msg = Array.isArray(parsed.message) ? parsed.message.join(' · ') : parsed.message;
      if (msg) return msg;
    } catch {
      /* fall through */
    }
  }
  return getErrorMessage(err, fallback);
}

export default apiClient;
