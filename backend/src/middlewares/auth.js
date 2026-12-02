const jwt = require('jsonwebtoken');
const { env } = require('../config/env');
const { query } = require('../config/db');
const { unauthorized } = require('../utils/errors');

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return next(unauthorized('Missing or invalid authorization token.'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (_) {
      return next(unauthorized('Invalid or expired session token.'));
    }

    const result = await query(
      'SELECT id, name, email, bio, avatar_url, privacy_setting, created_at, updated_at FROM users WHERE id = $1',
      [payload.sub]
    );

    if (result.rows.length === 0) {
      return next(unauthorized('User account no longer exists.'));
    }

    const row = result.rows[0];
    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      privacySetting: row.privacy_setting,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireAuth };
