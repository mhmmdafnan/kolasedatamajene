import { assertEnv, env } from './config/env.js';
import { pool } from './config/db.js';
import { createApp } from './app.js';

assertEnv();

const app = createApp();
const server = app.listen(env.port, () => {
  console.log(`Sosialisasi Statistik API berjalan di http://localhost:${env.port}`);
});

async function shutdown() {
  server.close();
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
