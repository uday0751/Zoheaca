// Pre-cutover, this file held a second, separate PostgreSQL-backed axios
// instance (its own token key, its own refresh logic) so the admin portal
// could authenticate against Postgres independently of the rest of the
// app's Mongo session. Post-cutover there is only one backend and one
// session — client.js itself is now that Postgres-backed client. This
// file is kept only so existing imports (adminPg.js, and anything else
// written against the pre-cutover dual-client setup) keep working
// unchanged.
export {
  default,
  TOKEN_KEY as PG_TOKEN_KEY,
  USER_KEY as PG_USER_KEY,
  clearSession as clearPgSession,
} from './client';
