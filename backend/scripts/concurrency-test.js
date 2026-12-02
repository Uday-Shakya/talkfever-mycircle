/**
 * Concurrency demonstration script.
 *
 * Fires N parallel POST /api/connections requests for the exact same (sender -> recipient)
 * pair simultaneously against a running backend server and verifies:
 *   - Exactly 1 request succeeds with HTTP 201 Created
 *   - All remaining requests fail gracefully with HTTP 409 Conflict
 *   - Exactly 1 connection exists in the sender's Circle
 *
 * Usage:
 *   BASE_URL=http://localhost:4000 node scripts/concurrency-test.js
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:4000';
const PARALLEL_COUNT = Number(process.env.PARALLEL_COUNT) || 10;

async function jsonFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  const runId = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const senderEmail = `concurrency-sender-${runId}@example.com`;
  const targetEmail = `concurrency-target-${runId}@example.com`;

  console.log(`Testing concurrent duplicate requests against ${BASE_URL} (n=${PARALLEL_COUNT})...`);

  const senderReg = await jsonFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Concurrency Sender',
      email: senderEmail,
      password: 'Password123!',
      privacySetting: 'anyone',
    }),
  });

  if (senderReg.status !== 201) {
    throw new Error(`Failed to register sender: ${senderReg.status} ${JSON.stringify(senderReg.body)}`);
  }

  const targetReg = await jsonFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Concurrency Target',
      email: targetEmail,
      password: 'Password123!',
      privacySetting: 'anyone',
    }),
  });

  if (targetReg.status !== 201) {
    throw new Error(`Failed to register target: ${targetReg.status} ${JSON.stringify(targetReg.body)}`);
  }

  const senderToken = senderReg.body.token;
  const targetId = targetReg.body.user.id;

  const requests = Array.from({ length: PARALLEL_COUNT }, () =>
    jsonFetch('/api/connections', {
      method: 'POST',
      headers: { Authorization: `Bearer ${senderToken}` },
      body: JSON.stringify({ targetUserId: targetId }),
    })
  );

  const results = await Promise.all(requests);
  const createdCount = results.filter((r) => r.status === 201).length;
  const conflictCount = results.filter((r) => r.status === 409).length;
  const otherStatuses = results.filter((r) => r.status !== 201 && r.status !== 409);

  const followingRes = await jsonFetch('/api/circle/following', {
    headers: { Authorization: `Bearer ${senderToken}` },
  });

  const storedConnectionsForTarget = (followingRes.body.items || []).filter(
    (item) => item.user.id === targetId
  ).length;

  console.log('Results:', {
    parallelRequests: PARALLEL_COUNT,
    created201: createdCount,
    conflicts409: conflictCount,
    unexpectedCount: otherStatuses.length,
    storedConnectionsForTarget,
  });

  if (
    createdCount !== 1 ||
    conflictCount !== PARALLEL_COUNT - 1 ||
    otherStatuses.length !== 0 ||
    storedConnectionsForTarget !== 1
  ) {
    throw new Error('Concurrency assertion failed!');
  }

  console.log('PASS: Simultaneous duplicate requests created exactly 1 connection.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
