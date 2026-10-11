// Local-dev-only embedded PostgreSQL, for machines without Docker or a
// system Postgres install. NOT used in production — a real deployment
// points DATABASE_URL at a managed Postgres instance (RDS, Cloud SQL, etc.)
// and never runs this script.
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '.pgdata');
const PORT = Number(process.env.EMBEDDED_PG_PORT || 5433);

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: 'zoheaca',
  password: 'zoheaca',
  port: PORT,
  persistent: true,
});

async function main() {
  // initdb refuses to run against a non-empty directory — only run it the
  // first time; every later start reuses the already-initialised cluster.
  const alreadyInitialised = fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'));
  if (!alreadyInitialised) {
    await pg.initialise();
  }
  await pg.start();
  await pg.createDatabase('zoheaca').catch(() => {});
  console.log(`Embedded PostgreSQL ready at postgresql://zoheaca:zoheaca@localhost:${PORT}/zoheaca`);
}

main().catch((err) => {
  console.error('Failed to start embedded PostgreSQL:', err);
  process.exit(1);
});

process.on('SIGINT', async () => {
  await pg.stop();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await pg.stop();
  process.exit(0);
});
