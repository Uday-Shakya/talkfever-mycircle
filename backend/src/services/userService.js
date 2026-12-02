const { query, withTransaction } = require('../config/db');
const { formatUser } = require('./authService');
const { badRequest, notFound } = require('../utils/errors');
const {
  sanitizeName,
  sanitizeBio,
  validateAvatarUrl,
  validatePrivacySetting,
  parsePagination,
  sanitizeSearchQuery,
} = require('../utils/sanitize');

async function searchUsers({ currentUserId, q, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });
  const searchTerm = sanitizeSearchQuery(q);
  const hasQuery = searchTerm.length > 0;
  const pattern = `%${searchTerm.replace(/[\\%_]/g, '\\$&')}%`;

  const blockJoins = `
     LEFT JOIN blocks b_out
       ON b_out.blocker_id = $1 AND b_out.blocked_id = u.id
     LEFT JOIN blocks b_in
       ON b_in.blocker_id = u.id AND b_in.blocked_id = $1`;

  const whereClause = hasQuery
    ? `u.id <> $1
       AND b_out.id IS NULL
       AND b_in.id IS NULL
       AND (u.name ILIKE $2 OR u.email ILIKE $2)`
    : `u.id <> $1
       AND b_out.id IS NULL
       AND b_in.id IS NULL`;

  const countParams = hasQuery ? [currentUserId, pattern] : [currentUserId];
  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM users u
     ${blockJoins}
     WHERE ${whereClause}`,
    countParams
  );
  const total = countRes.rows[0].total;

  const listParams = hasQuery
    ? [currentUserId, pattern, limit, offset]
    : [currentUserId, limit, offset];
  const limitParam = hasQuery ? '$3' : '$2';
  const offsetParam = hasQuery ? '$4' : '$3';

  const listRes = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.bio,
       u.avatar_url,
       u.privacy_setting,
       u.created_at,
       out_c.id AS outgoing_id,
       out_c.status AS outgoing_status,
       in_c.id AS incoming_id,
       in_c.status AS incoming_status
     FROM users u
     ${blockJoins}
     LEFT JOIN connections out_c
       ON out_c.requester_id = $1 AND out_c.recipient_id = u.id
     LEFT JOIN connections in_c
       ON in_c.requester_id = u.id AND in_c.recipient_id = $1
     WHERE ${whereClause}
     ORDER BY u.name ASC, u.created_at DESC
     LIMIT ${limitParam} OFFSET ${offsetParam}`,
    listParams
  );

  const items = listRes.rows.map((row) => {
    const outgoingStatus = row.outgoing_status || 'none';
    const incomingStatus = row.incoming_status || 'none';
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      privacySetting: row.privacy_setting,
      createdAt: row.created_at,
      relationship: {
        outgoingStatus,
        outgoingId: row.outgoing_id || null,
        incomingStatus,
        incomingId: row.incoming_id || null,
        canCircleBack: incomingStatus === 'active' && outgoingStatus === 'none',
      },
    };
  });

  return {
    users: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Updates user profile & privacy setting.
 *
 * Privacy transition rule:
 * - Switching from 'approval' -> 'anyone' automatically promotes all pending incoming
 *   requests for this user to 'active' inside the same transaction and logs 'accepted'
 *   events so pending requests don't become orphaned when a profile opens up.
 * - Switching from 'anyone' -> 'approval' preserves existing active connections and
 *   applies approval requirements to future incoming additions only.
 */
async function updateProfile(userId, payload = {}) {
  const hasName = Object.prototype.hasOwnProperty.call(payload, 'name');
  const hasBio = Object.prototype.hasOwnProperty.call(payload, 'bio');
  const hasAvatar = Object.prototype.hasOwnProperty.call(payload, 'avatarUrl');
  const hasPrivacy = Object.prototype.hasOwnProperty.call(payload, 'privacySetting');

  if (!hasName && !hasBio && !hasAvatar && !hasPrivacy) {
    throw badRequest('At least one profile field must be provided.', 'VALIDATION_ERROR');
  }

  return withTransaction(async (client) => {
    const currentRes = await client.query(
      `SELECT id, name, email, bio, avatar_url, privacy_setting, created_at, updated_at
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId]
    );

    if (currentRes.rows.length === 0) {
      throw notFound('User not found.');
    }

    const current = currentRes.rows[0];
    const nextName = hasName ? sanitizeName(payload.name) : current.name;
    const nextBio = hasBio ? sanitizeBio(payload.bio) : current.bio;
    const nextAvatarUrl = hasAvatar ? validateAvatarUrl(payload.avatarUrl) : current.avatar_url;
    const nextPrivacy = hasPrivacy
      ? validatePrivacySetting(payload.privacySetting)
      : current.privacy_setting;

    const updatedRes = await client.query(
      `UPDATE users
       SET name = $1,
           bio = $2,
           avatar_url = $3,
           privacy_setting = $4,
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, name, email, bio, avatar_url, privacy_setting, created_at, updated_at`,
      [nextName, nextBio, nextAvatarUrl, nextPrivacy, userId]
    );

    let autoAcceptedCount = 0;

    if (current.privacy_setting === 'approval' && nextPrivacy === 'anyone') {
      const promotedRes = await client.query(
        `UPDATE connections
         SET status = 'active',
             accepted_at = COALESCE(accepted_at, NOW()),
             updated_at = NOW()
         WHERE recipient_id = $1 AND status = 'pending'
         RETURNING requester_id`,
        [userId]
      );

      autoAcceptedCount = promotedRes.rows.length;

      for (const row of promotedRes.rows) {
        await client.query(
          `INSERT INTO activity_logs (actor_id, target_user_id, action)
           VALUES ($1, $2, 'accepted')`,
          [userId, row.requester_id]
        );
      }
    }

    return {
      user: formatUser(updatedRes.rows[0]),
      autoAcceptedCount,
    };
  });
}

module.exports = {
  searchUsers,
  updateProfile,
};
