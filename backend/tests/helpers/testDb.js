const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Pool } = require('pg');
const { newDb } = require('pg-mem');
const { setPool } = require('../../src/config/db');

let activeTestPool = null;

async function setupTestDatabase() {
  const schemaPath = path.resolve(__dirname, '../../src/db/migrations/001_initial_schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  if (process.env.TEST_DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    await pool.query('DROP TABLE IF EXISTS activity_logs, blocks, connections, users CASCADE;');
    await pool.query(schemaSql);
    setPool(pool);
    activeTestPool = pool;
    return { mode: 'postgres', pool };
  }

  const mem = newDb({ autoCreateForeignKeyIndices: true });
  mem.public.registerFunction({
    name: 'gen_random_uuid',
    returns: mem.public.getType('uuid'),
    impure: true,
    implementation: () => crypto.randomUUID(),
  });
  mem.public.none(schemaSql);

  const pgAdapter = mem.adapters.createPg();
  const pool = new pgAdapter.Pool();
  setPool(pool);
  activeTestPool = pool;
  return { mode: 'pg-mem', pool };
}

async function resetTestData() {
  if (!activeTestPool) return;
  await activeTestPool.query('DELETE FROM activity_logs;');
  await activeTestPool.query('DELETE FROM blocks;');
  await activeTestPool.query('DELETE FROM connections;');
  await activeTestPool.query('DELETE FROM users;');
}

async function teardownTestDatabase() {
  if (activeTestPool && typeof activeTestPool.end === 'function') {
    await activeTestPool.end();
    activeTestPool = null;
  }
}

module.exports = {
  setupTestDatabase,
  resetTestData,
  teardownTestDatabase,
};
