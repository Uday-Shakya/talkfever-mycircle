const { Pool } = require('pg');
const { env } = require('./env');

let activePool = null;

function createDefaultPool() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not configured.');
  }

  const useSsl = env.dbSsl || env.databaseUrl.includes('sslmode=require');
  return new Pool({
    connectionString: env.databaseUrl,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  });
}

function getPool() {
  if (!activePool) {
    activePool = createDefaultPool();
  }
  return activePool;
}

function setPool(customPool) {
  activePool = customPool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

/**
 * Executes a callback inside a PostgreSQL transaction.
 * Commits on success and rolls back on any thrown error.
 */
async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      // Ignore rollback errors if connection is already broken
    }
    throw err;
  } finally {
    client.release();
  }
}

async function closePool() {
  if (activePool && typeof activePool.end === 'function') {
    await activePool.end();
    activePool = null;
  }
}

module.exports = {
  getPool,
  setPool,
  query,
  withTransaction,
  closePool,
};
