const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { query } = require('../config/db');
const { conflict, unauthorized, notFound } = require('../utils/errors');
const {
  sanitizeName,
  normalizeEmail,
  validatePassword,
  sanitizeBio,
  validateAvatarUrl,
  validatePrivacySetting,
} = require('../utils/sanitize');

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    privacySetting: row.privacy_setting,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function register({ name, email, password, bio, avatarUrl, privacySetting }) {
  const cleanName = sanitizeName(name);
  const cleanEmail = normalizeEmail(email);
  const validPassword = validatePassword(password);
  const cleanBio = sanitizeBio(bio);
  const cleanAvatarUrl = validateAvatarUrl(avatarUrl);
  const cleanPrivacy = privacySetting === undefined ? 'anyone' : validatePrivacySetting(privacySetting);

  const existing = await query('SELECT id FROM users WHERE LOWER(email) = $1', [cleanEmail]);
  if (existing.rows.length > 0) {
    throw conflict('An account with this email already exists.', 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(validPassword, env.bcryptRounds);

  try {
    const result = await query(
      `INSERT INTO users (name, email, password_hash, bio, avatar_url, privacy_setting)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, bio, avatar_url, privacy_setting, created_at, updated_at`,
      [cleanName, cleanEmail, passwordHash, cleanBio, cleanAvatarUrl, cleanPrivacy]
    );

    const user = formatUser(result.rows[0]);
    const token = signAccessToken(user);
    return { user, token };
  } catch (err) {
    if (err.code === '23505') {
      throw conflict('An account with this email already exists.', 'EMAIL_IN_USE');
    }
    throw err;
  }
}

async function login({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  if (typeof password !== 'string' || password.length === 0) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const result = await query(
    `SELECT id, name, email, password_hash, bio, avatar_url, privacy_setting, created_at, updated_at
     FROM users
     WHERE LOWER(email) = $1`,
    [cleanEmail]
  );

  if (result.rows.length === 0) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const row = result.rows[0];
  const matches = await bcrypt.compare(password, row.password_hash);
  if (!matches) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const user = formatUser(row);
  const token = signAccessToken(user);
  return { user, token };
}

async function getCurrentUser(userId) {
  const result = await query(
    `SELECT id, name, email, bio, avatar_url, privacy_setting, created_at, updated_at
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw notFound('User not found.');
  }

  return formatUser(result.rows[0]);
}

module.exports = {
  formatUser,
  register,
  login,
  getCurrentUser,
};
