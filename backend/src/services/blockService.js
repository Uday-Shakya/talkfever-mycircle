const { query, withTransaction } = require('../config/db');
const { badRequest, conflict, notFound } = require('../utils/errors');
const { validateUuid } = require('../utils/sanitize');

async function blockUser({ actorId, targetUserId }) {
  const cleanTargetId = validateUuid(targetUserId, 'targetUserId');
  if (actorId === cleanTargetId) {
    throw badRequest('You cannot block yourself.', 'CANNOT_BLOCK_SELF');
  }

  return withTransaction(async (client) => {
    const userRes = await client.query(
      'SELECT id, name, email, avatar_url FROM users WHERE id = $1',
      [cleanTargetId]
    );

    if (userRes.rows.length === 0) {
      throw notFound('User not found.');
    }

    try {
      await client.query(
        'INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)',
        [actorId, cleanTargetId]
      );
    } catch (err) {
      if (err.code === '23505') {
        throw conflict('You have already blocked this user.');
      }
      throw err;
    }

    const deletedRes = await client.query(
      `DELETE FROM connections
       WHERE (requester_id = $1 AND recipient_id = $2)
          OR (requester_id = $2 AND recipient_id = $1)
       RETURNING id`,
      [actorId, cleanTargetId]
    );

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'blocked')`,
      [actorId, cleanTargetId]
    );

    return {
      blockedUser: {
        id: userRes.rows[0].id,
        name: userRes.rows[0].name,
        email: userRes.rows[0].email,
        avatarUrl: userRes.rows[0].avatar_url,
      },
      removedConnectionsCount: deletedRes.rows.length,
    };
  });
}

async function unblockUser({ actorId, targetUserId }) {
  const cleanTargetId = validateUuid(targetUserId, 'targetUserId');

  return withTransaction(async (client) => {
    const deletedRes = await client.query(
      `DELETE FROM blocks
       WHERE blocker_id = $1 AND blocked_id = $2
       RETURNING id`,
      [actorId, cleanTargetId]
    );

    if (deletedRes.rows.length === 0) {
      throw notFound('Block record not found.');
    }

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'unblocked')`,
      [actorId, cleanTargetId]
    );

    return { unblockedUserId: cleanTargetId };
  });
}

async function listBlockedUsers(actorId) {
  const res = await query(
    `SELECT b.id AS block_id, b.created_at AS blocked_at, u.id, u.name, u.email, u.avatar_url
     FROM blocks b
     JOIN users u ON u.id = b.blocked_id
     WHERE b.blocker_id = $1
     ORDER BY b.created_at DESC`,
    [actorId]
  );

  return res.rows.map((row) => ({
    blockId: row.block_id,
    blockedAt: row.blocked_at,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      avatarUrl: row.avatar_url,
    },
  }));
}

module.exports = {
  blockUser,
  unblockUser,
  listBlockedUsers,
};
