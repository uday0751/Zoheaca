import axios from 'axios';

// The application's one API client, pointed at the PostgreSQL backend
// (/api/pg/*) — the Mongo-backed /api/* surface is no longer the
// operational source of truth for any authenticated portal as of the
// production cutover (see MIGRATION_NOTES in the repo root, or the
// cutover phase's final report, for the full rationale and rollback
// procedure). Mongo's routes/controllers are left in place, untouched,
// for rollback only — nothing in the frontend calls them anymore.
//
// VITE_* variables are embedded at build time by Vite; they are NOT read
// from the .env file at runtime in the user's browser.  If VITE_API_URL
// is absent in a production build the request would silently hit a
// non-existent localhost server — so we fail fast with a clear message
// instead.  In development the dev-server port (6060) is the fallback.
const MONGO_API_BASE_URL = (() => {
  const url = import.meta.env.VITE_API_URL;
  if (url) return url;
  if (import.meta.env.PROD) {
    // Throw synchronously so the issue is immediately visible in the
    // browser console and Vercel deployment logs rather than as a
    // mysterious network error on every auth call.
    throw new Error(
      '[Zoheaca] VITE_API_URL is not configured. ' +
      'Add VITE_API_URL=https://<your-railway-backend>/api to Vercel ' +
      'Environment Variables and trigger a new deployment.',
    );
  }
  // Development fallback — backend dev server runs on port 6060
  // (see backend/.env.example PORT=6060).
  return 'http://localhost:6060/api';
})();
const API_BASE_URL = import.meta.env.VITE_PG_API_URL || `${MONGO_API_BASE_URL}/pg`;

// Same localStorage keys the app has always used for its session ('token'
// / 'user') — authSlice.js and every ProtectedRoute check already read
// these, so the cutover changes what backend issues and verifies the
// token, not how the rest of the app finds it.
export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  // The refresh token lives in an httpOnly cookie scoped to /api/pg/auth
  // (see backend/src/pg/utils/tokens.js) — cookies must ride along for
  // POST /auth/refresh to work.
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

let refreshPromise = null;

// Access tokens are short-lived (15m, see backend .env). On a 401 (other
// than from /auth itself), attempt exactly one silent refresh using the
// httpOnly cookie, then replay the original request. Concurrent 401s
// share a single in-flight refresh instead of each firing their own.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    if (!response || response.status !== 401 || config._retried || config.url?.includes('/auth/')) {
      return Promise.reject(error);
    }
    config._retried = true;
    try {
      if (!refreshPromise) {
        refreshPromise = apiClient.post('/auth/refresh').finally(() => {
          refreshPromise = null;
        });
      }
      const { data } = await refreshPromise;
      localStorage.setItem(TOKEN_KEY, data.accessToken);
      if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      config.headers.Authorization = `Bearer ${data.accessToken}`;
      return apiClient(config);
    } catch {
      clearSession();
      return Promise.reject(error);
    }
  },
);

export default apiClient;
