process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-circle-integration-tests';
process.env.BCRYPT_ROUNDS = '4';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { setupTestDatabase, resetTestData, teardownTestDatabase } = require('./helpers/testDb');

async function registerUser({
  name,
  email,
  password = 'Password123!',
  bio = '',
  privacySetting = 'anyone',
}) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
    bio,
    privacySetting,
  });
  assert.equal(res.status, 201, `Expected 201 registering ${email}, got ${res.status}: ${JSON.stringify(res.body)}`);
  return res.body;
}

describe('User Networking System (My Circle) API', () => {
  before(async () => {
    const info = await setupTestDatabase();
    console.log(`Running tests using ${info.mode} database adapter.`);
  });

  beforeEach(async () => {
    await resetTestData();
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('registers, logs in, validates input, and rejects unauthenticated access with consistent error shape', async () => {
    const unauth = await request(app).get('/api/circle/overview');
    assert.equal(unauth.status, 401);
    assert.equal(unauth.body.error.code, 'UNAUTHORIZED');
    assert.ok(typeof unauth.body.error.message === 'string');

    const badReg = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });
    assert.equal(badReg.status, 400);
    assert.equal(badReg.body.error.code, 'VALIDATION_ERROR');

    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com' });
    assert.equal(alice.user.email, 'alice@example.com');
    assert.equal(alice.user.passwordHash, undefined);
    assert.equal(alice.user.password_hash, undefined);

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'ALICE@example.com',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, 'EMAIL_IN_USE');

    const wrongLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword!',
    });
    assert.equal(wrongLogin.status, 401);

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.token);
  });

  it('enforces one-way connections, privacy modes, active-only counts, and safe removal', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com', privacySetting: 'anyone' });
    const bob = await registerUser({ name: 'Bob', email: 'bob@example.com', privacySetting: 'anyone' });
    const carol = await registerUser({ name: 'Carol', email: 'carol@example.com', privacySetting: 'approval' });

    // Alice adds Bob (open -> active immediately)
    const addBob = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: bob.user.id });
    assert.equal(addBob.status, 201);
    assert.equal(addBob.body.connection.status, 'active');

    // Alice requests Carol (approval -> pending)
    const addCarol = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });
    assert.equal(addCarol.status, 201);
    assert.equal(addCarol.body.connection.status, 'pending');

    // One-way check: Bob's following count must still be 0, followers count is 1
    const bobOverview = await request(app)
      .get('/api/circle/overview')
      .set('Authorization', `Bearer ${bob.token}`);
    assert.equal(bobOverview.status, 200);
    assert.deepEqual(bobOverview.body.counts, { followingCount: 0, followersCount: 1 });

    // Active-only count check: Alice has 1 active following (Bob) and 1 pending sent (Carol) -> followingCount must be 1
    const aliceOverview = await request(app)
      .get('/api/circle/overview')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.deepEqual(aliceOverview.body.counts, { followingCount: 1, followersCount: 0 });
    assert.deepEqual(aliceOverview.body.pendingCounts, { sentCount: 1, receivedCount: 0 });

    // Bob circles back Alice
    const circleBack = await request(app)
      .post('/api/connections/circle-back')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ targetUserId: alice.user.id });
    assert.equal(circleBack.status, 201);
    assert.equal(circleBack.body.connection.status, 'active');

    // Alice removes her outgoing connection to Bob -> Bob's connection to Alice MUST remain active!
    const removeBob = await request(app)
      .delete(`/api/connections/${addBob.body.connection.id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(removeBob.status, 200);

    const aliceOverviewAfter = await request(app)
      .get('/api/circle/overview')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.deepEqual(aliceOverviewAfter.body.counts, { followingCount: 0, followersCount: 1 });

    const bobFollowingAfter = await request(app)
      .get('/api/circle/following')
      .set('Authorization', `Bearer ${bob.token}`);
    assert.equal(bobFollowingAfter.body.items.length, 1);
    assert.equal(bobFollowingAfter.body.items[0].user.id, alice.user.id);
  });

  it('prevents adding self, prevents duplicates, and handles simultaneous requests safely', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com' });
    const bob = await registerUser({ name: 'Bob', email: 'bob@example.com' });

    const selfAdd = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: alice.user.id });
    assert.equal(selfAdd.status, 400);
    assert.equal(selfAdd.body.error.code, 'CANNOT_ADD_SELF');

    // Simultaneous parallel requests
    const parallelResults = await Promise.all(
      Array.from({ length: 6 }, () =>
        request(app)
          .post('/api/connections')
          .set('Authorization', `Bearer ${alice.token}`)
          .send({ targetUserId: bob.user.id })
      )
    );

    const created = parallelResults.filter((r) => r.status === 201);
    const conflicts = parallelResults.filter((r) => r.status === 409);
    assert.equal(created.length, 1);
    assert.equal(conflicts.length, 5);

    const following = await request(app)
      .get('/api/circle/following')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(following.body.items.length, 1);
  });

  it('enforces sender-only cancel and recipient-only accept/reject rules', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com' });
    const carol = await registerUser({ name: 'Carol', email: 'carol@example.com', privacySetting: 'approval' });
    const dave = await registerUser({ name: 'Dave', email: 'dave@example.com' });

    const req1 = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });
    assert.equal(req1.status, 201);
    const connId = req1.body.connection.id;

    // Sender cannot accept their own request
    const senderAccept = await request(app)
      .post(`/api/connections/${connId}/accept`)
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(senderAccept.status, 403);

    // Unrelated user cannot reject
    const daveReject = await request(app)
      .post(`/api/connections/${connId}/reject`)
      .set('Authorization', `Bearer ${dave.token}`);
    assert.equal(daveReject.status, 403);

    // Recipient cannot cancel sender's request
    const recipientCancel = await request(app)
      .post(`/api/connections/${connId}/cancel`)
      .set('Authorization', `Bearer ${carol.token}`);
    assert.equal(recipientCancel.status, 403);

    // Sender cancels pending request -> succeeds
    const senderCancel = await request(app)
      .post(`/api/connections/${connId}/cancel`)
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(senderCancel.status, 200);

    // Re-request and have Carol accept
    const req2 = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });
    assert.equal(req2.status, 201);

    const carolAccept = await request(app)
      .post(`/api/connections/${req2.body.connection.id}/accept`)
      .set('Authorization', `Bearer ${carol.token}`);
    assert.equal(carolAccept.status, 200);
    assert.equal(carolAccept.body.connection.status, 'active');

    // Cannot cancel once active
    const cancelActive = await request(app)
      .post(`/api/connections/${req2.body.connection.id}/cancel`)
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(cancelActive.status, 409);
  });

  it('auto-accepts pending incoming requests when switching privacy from approval to anyone', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com' });
    const carol = await registerUser({ name: 'Carol', email: 'carol@example.com', privacySetting: 'approval' });

    await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });

    const updateRes = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${carol.token}`)
      .send({ privacySetting: 'anyone', bio: 'Open for all!' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.autoAcceptedCount, 1);

    const carolOverview = await request(app)
      .get('/api/circle/overview')
      .set('Authorization', `Bearer ${carol.token}`);
    assert.deepEqual(carolOverview.body.counts, { followingCount: 0, followersCount: 1 });
    assert.deepEqual(carolOverview.body.pendingCounts, { sentCount: 0, receivedCount: 0 });
  });

  it('supports Discover search with relationship badges, blocking/unblocking, and activity timeline', async () => {
    const alice = await registerUser({ name: 'Alice Wonder', email: 'alice@example.com' });
    const bob = await registerUser({ name: 'Bob Builder', email: 'bob@example.com' });

    // Bob adds Alice
    await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ targetUserId: alice.user.id });

    // Alice searches Discover -> sees Bob with incomingStatus: active, canCircleBack: true
    const searchRes = await request(app)
      .get('/api/users?q=bob')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.users.length, 1);
    assert.equal(searchRes.body.users[0].relationship.incomingStatus, 'active');
    assert.equal(searchRes.body.users[0].relationship.canCircleBack, true);

    // Alice blocks Bob -> removes all connections & hides Alice from Bob
    const blockRes = await request(app)
      .post('/api/blocks')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: bob.user.id });
    assert.equal(blockRes.status, 201);
    assert.equal(blockRes.body.removedConnectionsCount, 1);

    // Bob cannot see Alice in Discover
    const bobSearch = await request(app)
      .get('/api/users?q=alice')
      .set('Authorization', `Bearer ${bob.token}`);
    assert.equal(bobSearch.status, 200);
    assert.equal(bobSearch.body.users.length, 0);

    // Bob cannot add Alice
    const bobAddBlocked = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ targetUserId: alice.user.id });
    assert.equal(bobAddBlocked.status, 404);

    // Activity timeline recorded events for Alice
    const activityRes = await request(app)
      .get('/api/activity')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(activityRes.status, 200);
    const actions = activityRes.body.items.map((item) => item.action);
    assert.ok(actions.includes('blocked'));
    assert.ok(actions.includes('added'));

    // Alice unblocks Bob
    const unblockRes = await request(app)
      .delete(`/api/blocks/${bob.user.id}`)
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(unblockRes.status, 200);
  });

  it('supports pagination, rejecting then re-requesting, and circle-back honoring approval privacy', async () => {
    const alice = await registerUser({ name: 'Alice', email: 'alice@example.com', privacySetting: 'anyone' });
    const carol = await registerUser({ name: 'Carol', email: 'carol@example.com', privacySetting: 'approval' });
    await registerUser({ name: 'User One', email: 'u1@example.com' });
    await registerUser({ name: 'User Two', email: 'u2@example.com' });

    // Pagination on Discover (3 other users, limit 2 -> 2 pages)
    const page1 = await request(app)
      .get('/api/users?page=1&limit=2')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.users.length, 2);
    assert.equal(page1.body.pagination.total, 3);
    assert.equal(page1.body.pagination.totalPages, 2);

    const page2 = await request(app)
      .get('/api/users?page=2&limit=2')
      .set('Authorization', `Bearer ${alice.token}`);
    assert.equal(page2.body.users.length, 1);

    // Carol adds Alice (active immediately because Alice is 'anyone')
    const carolAddsAlice = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${carol.token}`)
      .send({ targetUserId: alice.user.id });
    assert.equal(carolAddsAlice.status, 201);
    assert.equal(carolAddsAlice.body.connection.status, 'active');

    // Alice circles back Carol -> becomes pending because Carol is 'approval'
    const circleBackCarol = await request(app)
      .post('/api/connections/circle-back')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });
    assert.equal(circleBackCarol.status, 201);
    assert.equal(circleBackCarol.body.connection.status, 'pending');

    // Carol rejects Alice's request
    const rejectRes = await request(app)
      .post(`/api/connections/${circleBackCarol.body.connection.id}/reject`)
      .set('Authorization', `Bearer ${carol.token}`);
    assert.equal(rejectRes.status, 200);

    // Alice can re-request later without stale duplicate blocking her
    const reRequest = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ targetUserId: carol.user.id });
    assert.equal(reRequest.status, 201);
    assert.equal(reRequest.body.connection.status, 'pending');
  });

  it('accepts safe base64 image avatars on registration/update and rejects unsafe data URIs', async () => {
    const validDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const okReg = await request(app).post('/api/auth/register').send({
      name: 'Avatar User',
      email: 'avatar@example.com',
      password: 'Password123!',
      avatarUrl: validDataUrl,
    });
    assert.equal(okReg.status, 201);
    assert.equal(okReg.body.user.avatarUrl, validDataUrl);

    const badSvgReg = await request(app).post('/api/auth/register').send({
      name: 'Bad Avatar',
      email: 'badavatar@example.com',
      password: 'Password123!',
      avatarUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    });
    assert.equal(badSvgReg.status, 400);
    assert.equal(badSvgReg.body.error.code, 'VALIDATION_ERROR');
  });
});
