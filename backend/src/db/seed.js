const bcrypt = require('bcrypt');
const { env, validateRequiredEnv } = require('../config/env');
const { getPool, closePool } = require('../config/db');
const { runMigrations } = require('./migrate');

const SAMPLE_USERS = [
  {
    name: 'Aarav Mehta',
    email: 'aarav@example.com',
    bio: 'Product designer exploring calm social tools and human-centered systems.',
    privacySetting: 'anyone',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=AM',
  },
  {
    name: 'Maya Lin',
    email: 'maya@example.com',
    bio: 'Backend engineer who loves PostgreSQL, distributed systems, and espresso.',
    privacySetting: 'approval',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=ML',
  },
  {
    name: 'Liam Carter',
    email: 'liam@example.com',
    bio: 'Indie founder building developer workflows and weekend hardware projects.',
    privacySetting: 'anyone',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=LC',
  },
  {
    name: 'Sofia Patel',
    email: 'sofia@example.com',
    bio: 'UX researcher focused on privacy-first communities.',
    privacySetting: 'approval',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=SP',
  },
  {
    name: 'Noah Kim',
    email: 'noah@example.com',
    bio: 'Full-stack builder, cyclist, and typography enthusiast.',
    privacySetting: 'anyone',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=NK',
  },
];

async function seed() {
  validateRequiredEnv();
  await runMigrations();

  const pool = getPool();
  const passwordHash = await bcrypt.hash('Password123!', env.bcryptRounds);
  const createdIds = {};

  for (const user of SAMPLE_USERS) {
    const existing = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [
      user.email,
    ]);
    if (existing.rows.length > 0) {
      createdIds[user.email] = existing.rows[0].id;
      continue;
    }

    const res = await pool.query(
      `INSERT INTO users (name, email, password_hash, bio, avatar_url, privacy_setting)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [user.name, user.email, passwordHash, user.bio, user.avatarUrl, user.privacySetting]
    );
    createdIds[user.email] = res.rows[0].id;
  }

  const aaravId = createdIds['aarav@example.com'];
  const mayaId = createdIds['maya@example.com'];
  const liamId = createdIds['liam@example.com'];
  const sofiaId = createdIds['sofia@example.com'];

  const sampleConnections = [
    { from: aaravId, to: liamId, status: 'active' },
    { from: liamId, to: aaravId, status: 'active' },
    { from: sofiaId, to: aaravId, status: 'active' },
    { from: aaravId, to: mayaId, status: 'pending' },
  ];

  for (const conn of sampleConnections) {
    if (!conn.from || !conn.to) continue;
    await pool.query(
      `INSERT INTO connections (requester_id, recipient_id, status, accepted_at)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (requester_id, recipient_id) DO NOTHING`,
      [conn.from, conn.to, conn.status, conn.status === 'active' ? new Date() : null]
    );
  }

  console.log('Seed completed. Demo credentials (password: Password123!):');
  for (const user of SAMPLE_USERS) {
    console.log(` - ${user.email} (${user.privacySetting})`);
  }
}

if (require.main === module) {
  seed()
    .then(() => closePool())
    .catch((err) => {
      console.error('Seed failed:', err);
      return closePool().finally(() => process.exit(1));
    });
}

module.exports = { seed };
