const { query, withTransaction } = require('../config/db');
const { badRequest, conflict, forbidden, notFound } = require('../utils/errors');
const { validateUuid, parsePagination } = require('../utils/sanitize');

function formatConnection(row) {
  return {
    id: row.id,
    requesterId: row.requester_id,
    recipientId: row.recipient_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    acceptedAt: row.accepted_at,
  };
}

async function addConnection({ actorId, targetUserId, isCircleBack = false }) {
  const cleanTargetId = validateUuid(targetUserId, 'targetUserId');

  if (actorId === cleanTargetId) {
    throw badRequest('You cannot add yourself to your Circle.', 'CANNOT_ADD_SELF');
  }

  return withTransaction(async (client) => {
    const targetRes = await client.query(
      'SELECT id, name, email, bio, avatar_url, privacy_setting FROM users WHERE id = $1',
      [cleanTargetId]
    );

    if (targetRes.rows.length === 0) {
      throw notFound('User not found.');
    }

    const blockRes = await client.query(
      `SELECT blocker_id, blocked_id
       FROM blocks
       WHERE (blocker_id = $1 AND blocked_id = $2)
          OR (blocker_id = $2 AND blocked_id = $1)`,
      [actorId, cleanTargetId]
    );

    for (const block of blockRes.rows) {
      if (block.blocker_id === cleanTargetId) {
        // Hide the blocker from the blocked user
        throw notFound('User not found.');
      }
      if (block.blocker_id === actorId) {
        throw forbidden('You have blocked this user. Unblock them before adding.', 'USER_BLOCKED');
      }
    }

    if (isCircleBack) {
      const incomingRes = await client.query(
        `SELECT id FROM connections
         WHERE requester_id = $1 AND recipient_id = $2 AND status = 'active'`,
        [cleanTargetId, actorId]
      );
      if (incomingRes.rows.length === 0) {
        throw badRequest(
          'You can only circle back users who currently have an active connection with you.',
          'NOT_IN_FOLLOWERS'
        );
      }
    }

    const target = targetRes.rows[0];
    const nextStatus = target.privacy_setting === 'anyone' ? 'active' : 'pending';
    const acceptedAt = nextStatus === 'active' ? new Date() : null;

    let inserted;
    try {
      const insertRes = await client.query(
        `INSERT INTO connections (requester_id, recipient_id, status, accepted_at)
         VALUES ($1, $2, $3, $4)
         RETURNING id, requester_id, recipient_id, status, created_at, updated_at, accepted_at`,
        [actorId, cleanTargetId, nextStatus, acceptedAt]
      );
      inserted = insertRes.rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw conflict('You already have an active connection or pending request with this user.');
      }
      throw err;
    }

    const action =
      nextStatus === 'active' ? (isCircleBack ? 'circled_back' : 'added') : 'requested';

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, $3)`,
      [actorId, cleanTargetId, action]
    );

    return {
      connection: formatConnection(inserted),
      targetUser: {
        id: target.id,
        name: target.name,
        email: target.email,
        bio: target.bio,
        avatarUrl: target.avatar_url,
        privacySetting: target.privacy_setting,
      },
    };
  });
}

async function acceptRequest({ actorId, connectionId }) {
  const cleanConnectionId = validateUuid(connectionId, 'connectionId');

  return withTransaction(async (client) => {
    const connRes = await client.query(
      `SELECT id, requester_id, recipient_id, status, created_at, updated_at, accepted_at
       FROM connections
       WHERE id = $1
       FOR UPDATE`,
      [cleanConnectionId]
    );

    if (connRes.rows.length === 0) {
      throw notFound('Connection request not found.');
    }

    const conn = connRes.rows[0];
    if (conn.recipient_id !== actorId) {
      throw forbidden('Only the recipient can accept a connection request.');
    }
    if (conn.status !== 'pending') {
      throw conflict('This connection request has already been processed.');
    }

    const updatedRes = await client.query(
      `UPDATE connections
       SET status = 'active',
           accepted_at = NOW(),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, requester_id, recipient_id, status, created_at, updated_at, accepted_at`,
      [cleanConnectionId]
    );

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'accepted')`,
      [actorId, conn.requester_id]
    );

    return { connection: formatConnection(updatedRes.rows[0]) };
  });
}

async function rejectRequest({ actorId, connectionId }) {
  const cleanConnectionId = validateUuid(connectionId, 'connectionId');

  return withTransaction(async (client) => {
    const connRes = await client.query(
      `SELECT id, requester_id, recipient_id, status
       FROM connections
       WHERE id = $1
       FOR UPDATE`,
      [cleanConnectionId]
    );

    if (connRes.rows.length === 0) {
      throw notFound('Connection request not found.');
    }

    const conn = connRes.rows[0];
    if (conn.recipient_id !== actorId) {
      throw forbidden('Only the recipient can reject a connection request.');
    }
    if (conn.status !== 'pending') {
      throw conflict('Only pending requests can be rejected.');
    }

    await client.query('DELETE FROM connections WHERE id = $1', [cleanConnectionId]);

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'rejected')`,
      [actorId, conn.requester_id]
    );

    return { rejectedId: cleanConnectionId };
  });
}

async function cancelRequest({ actorId, connectionId }) {
  const cleanConnectionId = validateUuid(connectionId, 'connectionId');

  return withTransaction(async (client) => {
    const connRes = await client.query(
      `SELECT id, requester_id, recipient_id, status
       FROM connections
       WHERE id = $1
       FOR UPDATE`,
      [cleanConnectionId]
    );

    if (connRes.rows.length === 0) {
      throw notFound('Connection request not found.');
    }

    const conn = connRes.rows[0];
    if (conn.requester_id !== actorId) {
      throw forbidden('Only the sender can cancel a connection request.');
    }
    if (conn.status !== 'pending') {
      throw conflict('Only pending requests can be cancelled.');
    }

    await client.query('DELETE FROM connections WHERE id = $1', [cleanConnectionId]);

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'cancelled')`,
      [actorId, conn.recipient_id]
    );

    return { cancelledId: cleanConnectionId };
  });
}

async function removeConnection({ actorId, connectionId }) {
  const cleanConnectionId = validateUuid(connectionId, 'connectionId');

  return withTransaction(async (client) => {
    const connRes = await client.query(
      `SELECT id, requester_id, recipient_id, status
       FROM connections
       WHERE id = $1
       FOR UPDATE`,
      [cleanConnectionId]
    );

    if (connRes.rows.length === 0) {
      throw notFound('Connection not found.');
    }

    const conn = connRes.rows[0];
    if (conn.requester_id !== actorId) {
      throw forbidden('You can only remove connections you added.');
    }
    if (conn.status !== 'active') {
      throw conflict('Only active connections can be removed; cancel pending requests instead.');
    }

    await client.query('DELETE FROM connections WHERE id = $1', [cleanConnectionId]);

    await client.query(
      `INSERT INTO activity_logs (actor_id, target_user_id, action)
       VALUES ($1, $2, 'removed')`,
      [actorId, conn.recipient_id]
    );

    return { removedId: cleanConnectionId };
  });
}

async function getOverview(userId) {
  const res = await query(
    `SELECT
       COALESCE(SUM(CASE WHEN requester_id = $1 AND status = 'active' THEN 1 ELSE 0 END), 0)::int AS following_count,
       COALESCE(SUM(CASE WHEN recipient_id = $1 AND status = 'active' THEN 1 ELSE 0 END), 0)::int AS followers_count,
       COALESCE(SUM(CASE WHEN requester_id = $1 AND status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending_sent_count,
       COALESCE(SUM(CASE WHEN recipient_id = $1 AND status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending_received_count
     FROM connections
     WHERE requester_id = $1 OR recipient_id = $1`,
    [userId]
  );

  const row = res.rows[0];
  return {
    counts: {
      followingCount: row.following_count,
      followersCount: row.followers_count,
    },
    pendingCounts: {
      sentCount: row.pending_sent_count,
      receivedCount: row.pending_received_count,
    },
  };
}

async function listFollowing({ userId, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM connections c
     WHERE c.requester_id = $1 AND c.status = 'active'`,
    [userId]
  );
  const total = countRes.rows[0].total;

  const listRes = await query(
    `SELECT
       c.id AS connection_id,
       c.status,
       c.created_at AS connected_at,
       c.accepted_at,
       u.id,
       u.name,
       u.email,
       u.bio,
       u.avatar_url,
       u.privacy_setting,
       rev.status AS reverse_status
     FROM connections c
     JOIN users u ON u.id = c.recipient_id
     LEFT JOIN connections rev
       ON rev.requester_id = u.id AND rev.recipient_id = $1
     WHERE c.requester_id = $1 AND c.status = 'active'
     ORDER BY COALESCE(c.accepted_at, c.created_at) DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const items = listRes.rows.map((row) => ({
    connectionId: row.connection_id,
    status: row.status,
    connectedAt: row.accepted_at || row.connected_at,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      privacySetting: row.privacy_setting,
    },
    followsYouBack: row.reverse_status === 'active',
  }));

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function listFollowers({ userId, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM connections c
     WHERE c.recipient_id = $1 AND c.status = 'active'`,
    [userId]
  );
  const total = countRes.rows[0].total;

  const listRes = await query(
    `SELECT
       c.id AS connection_id,
       c.status,
       c.created_at AS connected_at,
       c.accepted_at,
       u.id,
       u.name,
       u.email,
       u.bio,
       u.avatar_url,
       u.privacy_setting,
       out_c.id AS my_outgoing_id,
       out_c.status AS my_outgoing_status
     FROM connections c
     JOIN users u ON u.id = c.requester_id
     LEFT JOIN connections out_c
       ON out_c.requester_id = $1 AND out_c.recipient_id = u.id
     WHERE c.recipient_id = $1 AND c.status = 'active'
     ORDER BY COALESCE(c.accepted_at, c.created_at) DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const items = listRes.rows.map((row) => {
    const myOutgoingStatus = row.my_outgoing_status || 'none';
    return {
      connectionId: row.connection_id,
      status: row.status,
      connectedAt: row.accepted_at || row.connected_at,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        bio: row.bio,
        avatarUrl: row.avatar_url,
        privacySetting: row.privacy_setting,
      },
      myOutgoingStatus,
      myOutgoingId: row.my_outgoing_id || null,
      canCircleBack: myOutgoingStatus === 'none',
    };
  });

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function listSentRequests({ userId, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM connections c
     WHERE c.requester_id = $1 AND c.status = 'pending'`,
    [userId]
  );
  const total = countRes.rows[0].total;

  const listRes = await query(
    `SELECT
       c.id AS connection_id,
       c.status,
       c.created_at AS requested_at,
       u.id,
       u.name,
       u.email,
       u.bio,
       u.avatar_url,
       u.privacy_setting
     FROM connections c
     JOIN users u ON u.id = c.recipient_id
     WHERE c.requester_id = $1 AND c.status = 'pending'
     ORDER BY c.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const items = listRes.rows.map((row) => ({
    connectionId: row.connection_id,
    status: row.status,
    requestedAt: row.requested_at,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      privacySetting: row.privacy_setting,
    },
  }));

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function listReceivedRequests({ userId, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM connections c
     WHERE c.recipient_id = $1 AND c.status = 'pending'`,
    [userId]
  );
  const total = countRes.rows[0].total;

  const listRes = await query(
    `SELECT
       c.id AS connection_id,
       c.status,
       c.created_at AS requested_at,
       u.id,
       u.name,
       u.email,
       u.bio,
       u.avatar_url,
       u.privacy_setting
     FROM connections c
     JOIN users u ON u.id = c.requester_id
     WHERE c.recipient_id = $1 AND c.status = 'pending'
     ORDER BY c.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const items = listRes.rows.map((row) => ({
    connectionId: row.connection_id,
    status: row.status,
    requestedAt: row.requested_at,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      bio: row.bio,
      avatarUrl: row.avatar_url,
      privacySetting: row.privacy_setting,
    },
  }));

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

module.exports = {
  addConnection,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  removeConnection,
  getOverview,
  listFollowing,
  listFollowers,
  listSentRequests,
  listReceivedRequests,
};
