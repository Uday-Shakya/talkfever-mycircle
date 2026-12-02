const { env, validateRequiredEnv } = require('./config/env');
const { closePool } = require('./config/db');
const { runMigrations } = require('./db/migrate');
const app = require('./app');

let server = null;

async function startServer() {
  validateRequiredEnv();
  await runMigrations();

  server = app.listen(env.port, () => {
    console.log(`My Circle API listening on port ${env.port} (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  } else {
    await closePool();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch(async (err) => {
  console.error('Failed to start server:', err);
  await closePool();
  process.exit(1);
});
