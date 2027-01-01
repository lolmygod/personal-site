import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store } from './store.mjs';
import { createApp } from './app.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const dbFile = process.env.SITE_DB || path.join(rootDir, 'data', 'site.db');

const store = await Store.open(dbFile);
const app = await createApp({ store, rootDir });

const server = app.listen(port, host, () => {
  const addr = server.address();
  console.log(`[personal-site] listening on http://${host}:${addr.port} · db=${dbFile}`);
});

function shutdown(signal) {
  console.log(`[personal-site] ${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
