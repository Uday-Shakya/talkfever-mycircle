const { query } = require('../config/db');
const { parsePagination } = require('../utils/sanitize');

async function listActivity({ userId, page: rawPage, limit: rawLimit }) {
  const { page, limit, offset } = parsePagination({ page: rawPage, limit: rawLimit });

  const blockJoins = `
    LEFT JOIN blocks b_actor
      ON b_actor.blocker_id = a.actor_id AND b_actor.blocked_id = $1
    LEFT JOIN blocks b_target
      ON b_target.blocker_id = a.target_user_id AND b_target.blocked_id = $1
  `;

  const visibilityWhere = `
    (
      a.actor_id = $1
      OR (a.target_user_id = $1 AND a.action IN ('added', 'requested', 'circled_back', 'accepted'))
    )
    AND b_actor.id IS NULL
    AND b_target.id IS NULL
  `;

  const countRes = await query(
    `SELECT COUNT(*)::int AS total
     FROM activity_logs a
     ${blockJoins}
     WHERE ${visibilityWhere}`,
    [userId]
  );
  const total = countRes.rows[0].total;

  const listRes = await query(
    `SELECT
       a.id,
       a.action,
       a.created_at,
       actor.id AS actor_id,
       actor.name AS actor_name,
       actor.avatar_url AS actor_avatar_url,
       target.id AS target_id,
       target.name AS target_name,
       target.avatar_url AS target_avatar_url
     FROM activity_logs a
     JOIN users actor ON actor.id = a.actor_id
     JOIN users target ON target.id = a.target_user_id
     ${blockJoins}
     WHERE ${visibilityWhere}
     ORDER BY a.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );

  const items = listRes.rows.map((row) => ({
    id: row.id,
    action: row.action,
    createdAt: row.created_at,
    isActor: row.actor_id === userId,
    actor: {
      id: row.actor_id,
      name: row.actor_name,
      avatarUrl: row.actor_avatar_url,
    },
    targetUser: {
      id: row.target_id,
      name: row.target_name,
      avatarUrl: row.target_avatar_url,
    },
  }));

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

module.exports = { listActivity };
