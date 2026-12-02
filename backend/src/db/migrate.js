const fs = require('fs');
const path = require('path');
const { validateRequiredEnv } = require('../config/env');
const { getPool, withTransaction, closePool } = require('../config/db');

async function runMigrations() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const appliedRes = await pool.query('SELECT filename FROM schema_migrations');
  const applied = new Set(appliedRes.rows.map((row) => row.filename));

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    });
    console.log(`Applied migration: ${file}`);
  }
}

if (require.main === module) {
  validateRequiredEnv();
  runMigrations()
    .then(() => {
      console.log('Migrations completed successfully.');
      return closePool();
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      return closePool().finally(() => process.exit(1));
    });
}

module.exports = { runMigrations };
