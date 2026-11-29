const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { createServer, get } = require('node:http');
const { generateKeyPairSync, sign } = require('node:crypto');
const bs58 = require('bs58').default;
const { createApp } = require('../dist/main');
const { Community } = require('../dist/community');
const { discover } = require('../dist/search');
const { Repository } = require('../dist/database');

const dir = mkdtempSync(join(tmpdir(), 'gs-regression-'));
process.env.GS_DB_PATH = join(dir, 'test.sqlite');
process.env.NODE_ENV = 'test';
for (const key of ['DATABASE_URL', 'GS_DATABASE', 'VERCEL', 'GS_DEMO_LOGIN', 'GS_AI_BASE_URL', 'GS_AI_MODEL', 'GS_AI_TOKEN', 'GS_AI_PROVIDER'])
  delete process.env[key];
for (const id of ['member', 'friend', 'host', 'admin', 'builder'])
  process.env['GS_' + id.toUpperCase() + '_EMAIL'] = id + '@example.test';

let app, url, c, host, admin, member, builder;
async function call(path, body, cookie, more = {}) {
  const headers = { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...more };
  const res = await fetch(url + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { code: res.status, json: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
}
async function login(persona) {
  const r = await call('/auth/demo', { persona });
  assert.equal(r.code, 200);
  assert.equal(r.json.currentUser.id, persona);
  assert.ok(r.cookie);
  return r.cookie;
}
const eventsOf = (json) => json.events.map((e) => e.heat);
before(async () => {
  app = await createApp();
  await app.listen(0, '127.0.0.1');
  url = (await app.getUrl()) + '/api';
  c = app.get(Community);
  host = await login('host');
  admin = await login('admin');
  member = await login('member');
  builder = await login('builder');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('anonymous state exposes aggregates and opted-in public profiles, without email or privileged personas', async () => {
  const { json, code } = await call('/state');
  assert.equal(code, 200);
  assert.equal(json.currentUser, null);
  assert.deepEqual(eventsOf(json), [0, 0]);
  assert.deepEqual(
    json.people.map((p) => p.id),
    ['builder', 'friend', 'member'],
  );
  assert.ok(!JSON.stringify(json).includes('@'));
});
test('API scopes membership, fixed importer, grant and self-owned form', async () => {
  assert.equal((await call('/events/a/import', { csv: 'x' })).code, 401);
  for (const bad of [member, admin, builder])
    assert.equal((await call('/events/a/import', { csv: 'x' }, bad)).code, 403);
  assert.equal((await call('/events/b/import', { csv: 'x' }, host)).code, 404);
  assert.equal((await call('/admin/grant', { personId: 'builder' })).code, 401);
  assert.equal((await call('/admin/grant', { personId: 'builder' }, host)).code, 403);
  assert.equal((await call('/admin/grant', { personId: 'member' }, admin)).code, 400);
  assert.equal(
    (await call('/admin/grant', { personId: 'builder', reason: 'private@example.test' }, admin)).code,
    400,
  );
  assert.equal((await call('/events/b/register', {})).code, 401);
  assert.equal((await call('/events/b/register', { email: 'builder@example.test' }, member)).code, 403);
  assert.equal((await call('/events/b/register', { personId: 'builder', score: 55 }, member)).code, 400);
  assert.equal((await call('/events/b/cancel', { personId: 'builder' }, member)).code, 400);
  assert.deepEqual(eventsOf((await call('/state')).json), [0, 0]);
});
test('invalid origin, host, role injection and revoked cookie are rejected', async () => {
  assert.equal(
    (await call('/auth/demo', { persona: 'admin' }, null, { Origin: 'https://elsewhere.example' })).code,
    403,
  );
  const code = await new Promise((resolve, reject) => {
    get(url + '/state', { headers: { Host: 'elsewhere.example' } }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).on('error', reject);
  });
  assert.equal(code, 403);
  assert.equal((await call('/auth/demo', { persona: 'member', role: 'admin' })).code, 400);
  assert.equal((await call('/auth/demo', { persona: 'no-such-person' })).code, 400);
  const cookie = await login('friend');
  assert.equal((await call('/auth/logout', {}, cookie)).code, 200);
  assert.equal((await call('/events/b/register', {}, cookie)).code, 401);
});
test('malformed import reports row errors and leaves existing state and guest identities untouched', async () => {
  const csv = 'name,email,approval_status,checked_in\nGhost,ghost@example.test,approved,true\nBad,bad-email,approved,true';
  const preview = await call('/events/a/preview', { csv }, host);
  assert.equal(preview.code, 200);
  assert.equal(preview.json.summary.errors, 1);
  assert.equal(preview.json.summary.approved, 1);
  assert.equal(preview.json.summary.checkedIn, 1);
  assert.equal(preview.json.summary.cancelled, 0);
  const malformedApproved = await call('/events/a/preview', {
    csv: 'name,email,approval_status,checked_in\nBad,bad-email,approved,true',
  }, host);
  assert.equal(malformedApproved.json.summary.approved, 0);
  assert.equal(malformedApproved.json.summary.checkedIn, 0);
  assert.equal(malformedApproved.json.summary.cancelled, 0);
  assert.equal((await call('/events/a/import', { csv }, host)).code, 400);
  assert.equal(await c.repo.byEmail('ghost@example.test'), undefined);
  assert.equal((await call('/events/a/preview', { csv: 'name,n\na,b' }, host)).code, 400);
});
test('parallel previews calculate isolated projections without exposing or saving guest writes', async () => {
  const csv = 'name,email,approval_status,checked_in,updated_at\n'
    + 'Preview Only,preview-only@example.test,approved,true,2026-12-05T02:00:00Z';
  const [first, second, state] = await Promise.all([
    call('/events/a/preview', { csv }, host),
    call('/events/a/preview', { csv }, host),
    call('/state'),
  ]);
  assert.equal(first.code, 200);
  assert.equal(second.code, 200);
  assert.equal(first.json.projectedHeat, 1);
  assert.deepEqual(first.json, second.json);
  assert.equal(state.json.events[0].heat, 0);
  assert.equal(await c.repo.byEmail('preview-only@example.test'), undefined);
});

test('Club B verifies a simulated Club A passport and freezes it only on the holder’s own RSVP', async () => {
  const endpoint = '/passport-demo';
  const artifact = await call(endpoint);
  assert.equal(artifact.code, 200);
  assert.equal(artifact.json.network, 'simulation');
  assert.equal(artifact.json.rank, 55);
  for (const field of ['issuer', 'recipient', 'address', 'signature']) assert.ok(artifact.json[field]);
  for (const action of ['verify', 'register']) {
    const route = `${endpoint}/${action}`;
    assert.equal((await call(route, {})).code, 401);
    for (const other of [member, admin, host]) assert.equal((await call(route, {}, other)).code, 403);
    assert.equal((await call(route, { personId: 'builder', rank: 999 }, builder)).code, 400);
  }

  const initial = (await call('/state', undefined, builder)).json;
  const verification = await call(`${endpoint}/verify`, {}, builder);
  assert.equal(verification.code, 200);
  assert.deepEqual(verification.json, { verified: true, network: 'simulation', rank: 55 });
  assert.deepEqual((await call('/state', undefined, builder)).json, initial);

  const adapter = require('../dist/passport');
  const loadChain = adapter.passportChain;
  try {
    const chain = await loadChain();
    adapter.passportChain = () => ({ ...chain, readPassport: async () => ({ ...artifact.json, rank: 99 }) });
    for (const action of ['verify', 'register']) {
      assert.equal((await call(`${endpoint}/${action}`, {}, builder)).code, 422);
    }
    assert.deepEqual((await call('/state', undefined, builder)).json, initial);
  } finally {
    adapter.passportChain = loadChain;
  }

  const workshop = (state) => state.events.find((e) => e.id === 'b');
  const ordinary = await call('/events/b/register', {}, builder);
  assert.equal((await call(`${endpoint}/register`, {}, builder)).code, 409);
  assert.deepEqual((await call('/state', undefined, builder)).json, ordinary.json);
  await call('/events/b/cancel', {}, builder);
  const joined = await Promise.all([1, 2].map(() => call(`${endpoint}/register`, {}, builder)));
  for (const result of joined) {
    assert.equal(result.code, 200);
    const card = workshop(result.json);
    assert.equal(card.registrationCount, 1);
    assert.equal(card.heat, 55 + initial.currentUser.attendanceBonus);
    assert.equal(card.registrations[0].proofNetwork, 'simulation');
    assert.equal(card.registrations[0].proofAddress, artifact.json.address);
    assert.deepEqual(result.json.currentUser, initial.currentUser);
  }
  assert.deepEqual(workshop((await call('/state')).json), workshop(joined[0].json));
  const cancelled = workshop((await call('/events/b/cancel', {}, builder)).json);
  assert.equal(cancelled.heat, 0);
  assert.equal(cancelled.registrations[0].proofNetwork, null);
  const next = workshop((await call('/events/b/register', {}, builder)).json);
  assert.equal(next.heat, initial.currentUser.score);
  assert.equal(next.registrations[0].proofAddress, null);
  assert.equal(next.registrations[0].proofNetwork, null);
  await call('/events/b/cancel', {}, builder);
});

test('full scenario: preview, import 2, approve 55, import 57, check in 55.1, form B 55.1 then cancel', async () => {
  const { json: s } = await call('/events/a/samples', undefined, host);
  const preview = await call('/events/a/preview', { csv: s.initial }, host);
  assert.equal(preview.json.projectedHeat, 2);
  assert.deepEqual(eventsOf((await call('/state')).json), [0, 0]);
  assert.equal((await call('/events/a/import', { csv: s.initial }, host)).json.state.events[0].heat, 2);
  const reason = 'Căn cứ minh họa được duyệt cho kịch bản hai CLB.';
  const grant = await call('/admin/grant', { personId: 'builder', reason }, admin);
  const approval = grant.json.people.find((x) => x.id === 'builder');
  assert.equal(approval.reviewReason, reason);
  assert.ok(!Number.isNaN(Date.parse(approval.reviewedAt)));
  assert.equal(grant.json.people.find((x) => x.id === 'builder').credential, 'demo');
  assert.equal((await call('/events/a/import', { csv: s.builder }, host)).json.state.events[0].heat, 57);
  for (let i = 0; i < 2; i++) {
    const checked = await call('/events/a/import', { csv: s.checkin }, host);
    const state = checked.json.state;
    assert.equal(state.people.find((x) => x.id === 'builder').score, 55.1);
    assert.deepEqual(eventsOf(state), [57, 0]);
    assert.equal(state.events[0].checkInCount, 1);
    if (i) assert.equal(checked.json.summary.ignored, 3);
  }
  const repeatGrant = await call('/admin/grant', { personId: 'builder', reason: 'Lý do thứ hai' }, admin);
  assert.equal(repeatGrant.json.people.find((x) => x.id === 'builder').reviewReason, reason);
  assert.equal(repeatGrant.json.people.find((x) => x.id === 'builder').reviewedAt, approval.reviewedAt);
  for (let i = 0; i < 2; i++) {
    const res = await call('/events/b/register', { email: ' BUILDER@example.test ' }, builder);
    assert.deepEqual(eventsOf(res.json), [57, 55.1]);
    assert.equal(res.json.events[1].registrationCount, 1);
  }
  for (let i = 0; i < 2; i++)
    assert.deepEqual(eventsOf((await call('/events/b/cancel', {}, builder)).json), [57, 0]);
  const p = await c.repo.person('builder');
  assert.equal(p.base + p.bonus, 551);
});
test('a portable rank preserves the holder’s earned attendance bonus in the new heat snapshot', async () => {
  const result = await call('/passport-demo/register', {}, builder);
  assert.equal(result.code, 200);
  assert.equal(result.json.currentUser.attendanceBonus, 0.1);
  assert.equal(result.json.events.find((e) => e.id === 'b').heat, 55.1);
  await call('/events/b/cancel', {}, builder);
});
test('private imported guests stay private, pending rows are cold, cancellation uses the frozen weight and stale rows cannot resurrect them', async () => {
  const row = (status, date, checked = false) =>
    'Name,Email Address,Approval Status,Checked In,Updated At\n"Private, guest",private@example.test,' +
    status +
    ',' +
    checked +
    ',' +
    date;
  const apply = async (status, date, checked = false) =>
    (await call('/events/a/import', { csv: row(status, date, checked) }, host)).json;
  const baseline = (await call('/state')).json.events[0].heat;
  assert.equal((await apply('waitlist', '2026-01-01')).state.events[0].heat, baseline);
  assert.equal((await apply('approved', '2026-01-02', true)).state.events[0].heat, baseline + 1);
  assert.equal((await apply('declined', '2026-01-04')).state.events[0].heat, baseline);
  const stale = await apply('approved', '2026-01-03');
  assert.equal(stale.rows[0].action, 'stale');
  assert.equal(stale.state.events[0].heat, baseline);
  assert.equal((await apply('approved', '2026-01-05')).state.events[0].heat, baseline + 1.1);
  const publicJson = JSON.stringify((await call('/state')).json);
  assert.ok(!publicJson.includes('Private, guest'));
  assert.ok(!publicJson.includes('private@example.test'));
});
test('undated Luma duplicate ticket rows count one person and one attendance credit', async () => {
  const head = 'Name,Email,Approval Status,Checked In\n';
  const raw = 'D,group@example.test,approved,false\nD,group@example.test,approved,true';
  const imported = (await call('/events/a/import', { csv: '\ufeff' + head + raw }, host)).json;
  assert.equal(imported.rows.length, 2);
  const id = (await c.repo.byEmail('group@example.test')).id;
  assert.equal((await c.repo.person(id)).bonus, 1);
  assert.equal((await c.repo.registration('a', id)).weight, 10);
  await call('/events/a/import', { csv: head + 'D,group@example.test,declined,false' }, host);
  const replay = await call('/events/a/import', { csv: head + 'D,group@example.test,approved,true' }, host);
  assert.equal(replay.json.rows[0].action, 'stale');
  assert.equal((await c.repo.registration('a', id)).status, 'cancelled');
});
test('fraction caps at nine tenths, repeated attendance cannot pay twice, reopening the file retains snapshots', async () => {
  await c.repo.transaction(async (tx) => {
    for (let i = 0; i < 12; i++) await c.creditAttendance(tx, 'synthetic-test-' + i, 'member');
    await c.creditAttendance(tx, 'synthetic-test-0', 'member');
  });
  assert.equal((await c.repo.person('member')).bonus, 9);
  const db = new Repository(process.env.GS_DB_PATH);
  try {
    assert.equal((await db.person('member')).bonus, 9);
    assert.equal((await db.registration('a', 'member')).weight, 10);
    assert.equal((await db.one('SELECT reviewer FROM reviews WHERE person=?', 'builder')).reviewer, 'admin');
  } finally {
    await db.close();
  }
});
test('devnet promotion fails closed before a valid trusted proof; demo is explicitly labeled', async () => {
  assert.equal((await call('/admin/verify', { personId: 'builder', proofAddress: 'bad' }, admin)).code, 400);
  assert.equal(
    (await call('/admin/verify', { personId: 'builder', proofAddress: '1'.repeat(32) }, member)).code,
    403,
  );
  assert.equal(
    (await call('/admin/verify', { personId: 'builder', proofAddress: '1'.repeat(32) }, admin)).code,
    422,
  );
  assert.equal((await c.repo.person('builder')).credential, 'demo');
});
test('wallet link verifies the exact signed nonce in the issuing member session and rejects reuse', async () => {
  const key = generateKeyPairSync('ed25519'),
    other = generateKeyPairSync('ed25519');
  const addressOf = (k) => bs58.encode(k.publicKey.export({ format: 'der', type: 'spki' }).subarray(-32));
  const walletAddress = addressOf(key);
  const challenge = (cookie, address = walletAddress) =>
    call('/wallet/challenge', { walletAddress: address }, cookie);
  const submit = (cookie, signature) => call('/wallet/verify', { walletAddress, signature }, cookie);
  assert.equal((await challenge(undefined)).code, 401);
  assert.equal((await challenge(host)).code, 403);
  assert.equal((await challenge(builder, 'invalid')).code, 400);
  const first = await challenge(builder);
  assert.equal(first.code, 200);
  assert.ok(first.json.message.includes(walletAddress));
  const signatureFor = (message, k = key) =>
    sign(null, Buffer.from(message), k.privateKey).toString('base64');
  const replacement = await challenge(builder);
  assert.notEqual(first.json.message, replacement.json.message);
  assert.equal((await submit(builder, signatureFor(first.json.message))).code, 403);
  const signature = signatureFor(replacement.json.message);
  assert.equal((await submit(member, signature)).code, 400);
  assert.equal((await submit(builder, signatureFor(replacement.json.message, other))).code, 403);
  const accepted = await submit(builder, signature);
  assert.equal(accepted.json.currentUser.walletAddress, walletAddress);
  assert.equal(accepted.json.currentUser.credential, 'demo');
  assert.equal((await submit(builder, signature)).code, 400);
  assert.equal((await challenge(member)).code, 409);
  assert.equal((await challenge(builder, addressOf(other))).code, 409);
  const expires = await challenge(member, addressOf(other));
  await c.repo.run('UPDATE wallet_challenges SET expires=0 WHERE address=?', addressOf(other));
  assert.equal(
    (
      await call(
        '/wallet/verify',
        { walletAddress: addressOf(other), signature: signatureFor(expires.json.message, other) },
        member,
      )
    ).code,
    400,
  );
  assert.equal(await c.repo.wallet('member'), null);
});
test('SAS integration passes the linked wallet and only promotes after verifier success (fixture)', async () => {
  const verifier = require('../dist/devnet'),
    original = verifier.verifyDevnet;
  const proofAddress = bs58.encode(Buffer.alloc(32, 7)),
    boundWallet = await c.repo.wallet('builder');
  const payload = { personId: 'builder', proofAddress };
  let args;
  try {
    verifier.verifyDevnet = async () => {
      throw Error('Chứng nhận thử không hợp lệ.');
    };
    assert.equal((await call('/admin/verify', payload, admin)).code, 422);
    assert.equal((await c.repo.person('builder')).credential, 'demo');
    verifier.verifyDevnet = async (...values) => {
      args = values;
    };
    const result = await call('/admin/verify', payload, admin);
    assert.deepEqual(args, ['builder', proofAddress, boundWallet]);
    const p = result.json.people.find((x) => x.id === 'builder');
    assert.equal(p.credential, 'devnet');
    assert.equal(p.score, 55.1);
    assert.equal(p.proofAddress, proofAddress);
    const duplicate = await call('/admin/grant', { personId: 'builder' }, admin);
    assert.equal(duplicate.json.people.find((x) => x.id === 'builder').credential, 'devnet');
  } finally {
    verifier.verifyDevnet = original;
  }
});
test('local grounded discovery handles beginner workshop, unmatched city, and attendee visibility', async () => {
  const r = await call('/search', { query: 'Workshop Solana cho người mới ở Đà Nẵng' });
  assert.equal(r.code, 200);
  assert.equal(r.json.mode, 'local');
  assert.deepEqual(
    r.json.events.map((x) => x.id),
    ['b'],
  );
  assert.ok(r.json.answer.includes('Đà Nẵng'));
  assert.equal((await call('/search', { query: 'workshop ở Hà Nội' })).json.events.length, 0);
  assert.deepEqual(
    (await call('/search', { query: 'An đăng ký ở đâu?' })).json.events.map((x) => x.id),
    ['a'],
  );
  assert.equal((await call('/search', { query: ' ' })).code, 400);
  const english = await call('/search', { query: 'Solana workshops for beginners in Danang', language: 'en' });
  assert.equal(english.code, 200);
  assert.deepEqual(english.json.events.map(e => e.id), ['b']);
  assert.match(english.json.answer, /^Found 1 matching event\./);
  assert.match(english.json.events[0].reason, /Beginner · Hot score/);
  const named = await call('/search', { query: 'Which events is An attending?', language: 'en' });
  assert.deepEqual(named.json.events.map(e => e.id), ['a']);
  assert.match(named.json.people[0].reason, /Solana profile/);
  assert.deepEqual((await call('/search', { query: 'Find an event', language: 'en' })).json.events.map(e => e.id).sort(), ['a','b']);
  assert.match((await call('/search', { query: 'workshops in Hanoi', language: 'en' })).json.answer, /^No events match/);
  assert.match((await call('/search', { query: ' ', language: 'en' })).json.message, /500 characters/);
  assert.equal((await call('/search', { query: 'Solana', language: [] })).code, 400);
});
test('calendar search uses Vietnam-local dates, explicit date ranges, and relative week/weekend', async () => {
  const reference = new Date('2026-11-28T17:15:00Z'); // Sunday 00:15 in Da Nang
  const ids = async (query) => (await discover(query, await c.state(), reference)).events.map((x) => x.id);
  assert.deepEqual(await ids('Sự kiện cuối tuần này'), []);
  assert.deepEqual(await ids('Sự kiện cuối tuần sau'), ['a']);
  assert.deepEqual(await ids('Từ ngày 06/12 đến 13/12'), ['b']);
  assert.deepEqual(await ids('Ngày 2026-12-05'), ['a']);
  assert.deepEqual(await ids('Tháng 11'), []);
});
test('English search translates bundled titles once and keeps organizer titles as entered', async () => {
  const state = await c.state();
  const original = state.events.find(event => event.id === 'b');
  const event = { ...original, title: 'Workshop chào thành viên mới' };
  const search = (title, language) => discover('Solana', {
    ...state, events: [{ ...event, title }],
  }, new Date(), async () => false, language);
  const english = await search(event.title, 'en');
  assert.equal(english.events[0].id, original.id);
  assert.equal(english.events[0].title, 'Welcome Workshop');
  assert.ok(english.answer.includes('Welcome Workshop'));
  assert.equal((await search(event.title, 'vi')).events[0].title, event.title);
  assert.equal((await search('Sự kiện của ban tổ chức', 'en')).events[0].title, 'Sự kiện của ban tổ chức');
});
test('model ranks only supplied public evidence; invalid IDs trigger local fallback', async () => {
  let payload,
    path,
    good = true;
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      payload = JSON.parse(raw);
      path = req.url;
      res.setHeader('Content-Type', 'application/json');
      const message = { content: JSON.stringify({ events: [good ? 'b' : 'fake'], people: [] }) };
      res.end(JSON.stringify(path === '/api/chat' ? { message } : { choices: [{ message }] }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.env.GS_AI_BASE_URL = 'http://127.0.0.1:' + server.address().port + '/v1';
  process.env.GS_AI_MODEL = 'fixture';
  try {
    const r = await discover('Sự kiện Solana', await c.state());
    assert.equal(r.mode, 'llm');
    assert.equal(r.events[0].id, 'b');
    assert.equal(path, '/v1/chat/completions');
    assert.ok(!JSON.stringify(payload).includes('@example.test'));
    assert.equal((await call('/search', { query: 'Solana' })).json.mode, 'local');
    const english = await call('/search', { query: 'Solana', language: 'en' }, member);
    assert.equal(english.json.mode, 'llm');
    assert.match(english.json.answer, /^Found 1 matching event/);
    assert.equal(JSON.parse(payload.messages[1].content).language, 'en');
    good = false;
    assert.equal((await discover('Workshop', await c.state())).mode, 'local');
    good = true;
    process.env.GS_AI_PROVIDER = 'ollama';
    assert.equal((await discover('Workshop', await c.state())).mode, 'llm');
    assert.equal(path, '/api/chat');
    assert.equal(payload.think, false);
  } finally {
    delete process.env.GS_AI_BASE_URL;
    delete process.env.GS_AI_MODEL;
    delete process.env.GS_AI_PROVIDER;
    await new Promise((resolve) => server.close(resolve));
  }
});

test('catalog persists metadata, orders cards, and scopes form and Luma actions to the selected event', async () => {
  await c.repo.run(
    "INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?)",
    'city-form', 'Rust Clinic', 'form', '2026-11-01', 'TP. Hồ Chí Minh', 'Advanced',
    'Test Club', '["Rust","Workshop"]', 'Synthetic event',
  );
  await c.repo.run(
    "INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?)",
    'city-luma', 'Du lịch dữ liệu', 'luma', '2026-11-01', 'Huế', 'Beginner',
    'Test Club', '["Data"]', 'Synthetic event',
  );
  const state = (await call('/state')).json;
  assert.deepEqual(state.events.map((event) => event.id), ['city-form', 'city-luma', 'a', 'b']);
  assert.deepEqual(state.events[0].topics, ['Rust', 'Workshop']);
  const aHeat = state.events.find((event) => event.id === 'a').heat;
  const bRegistration = await c.repo.registration('b', 'builder');
  const score = state.people.find((p) => p.id === 'builder').score;
  for (let i = 0; i < 2; i++) {
    const registered = await call('/events/city-form/register', {}, builder);
    assert.equal(registered.code, 200);
    assert.equal(registered.json.events[0].heat, score);
    assert.equal(registered.json.events[0].registrationCount, 1);
  }
  for (const id of ['unknown', 'city-luma', 'a']) {
    for (const action of ['register', 'cancel']) {
      assert.equal((await call('/events/' + id + '/' + action, {}, builder)).code, 404);
    }
  }
  const csv = 'Name,Email,Approval Status\nNew,new@example.test,approved';
  for (const id of ['unknown', 'city-form', 'city-luma']) {
    for (const action of ['preview', 'import']) {
      assert.equal((await call('/events/' + id + '/' + action, { csv }, host)).code, 404);
    }
    assert.equal((await call('/events/' + id + '/samples', undefined, host)).code, 404);
  }
  assert.equal((await call('/events/a/preview', { csv }, host)).json.projectedHeat, aHeat + 1);
  assert.equal(await c.repo.byEmail('new@example.test'), undefined);
  assert.equal((await call('/events/city-form/cancel', {}, member)).json.events[0].heat, score);
  for (let i = 0; i < 2; i++)
    assert.equal((await call('/events/city-form/cancel', {}, builder)).json.events[0].heat, 0);
  assert.deepEqual(await c.repo.registration('b', 'builder'), bRegistration);
  assert.equal(await c.repo.registration('city-luma', 'builder'), undefined);
  assert.equal(await c.repo.registration('unknown', 'builder'), undefined);
  assert.equal((await call('/state')).json.events.find((event) => event.id === 'a').heat, aHeat);
  await c.repo.run("UPDATE events SET title='Saved workshop' WHERE id='b'");
  const reopened = new Repository(process.env.GS_DB_PATH);
  try {
    assert.equal((await reopened.events()).find((event) => event.id === 'b').title, 'Saved workshop');
    assert.equal((await reopened.events()).length, 4);
  } finally {
    await reopened.close();
  }
  for (const city of ['TP. Hồ Chí Minh', 'Sài Gòn', 'TPHCM']) {
    const result = (await call('/search', { query: 'Workshop Rust nâng cao ở ' + city })).json;
    assert.deepEqual(result.events.map((event) => event.id), ['city-form']);
    assert.match(result.events[0].reason, /Nâng cao/);
  }
  assert.deepEqual((await call('/search', { query: 'Workshop Rust ở Huế' })).json.events, []);
  assert.deepEqual((await call('/search', { query: 'Data ở Huế' })).json.events.map((e) => e.id), ['city-luma']);
  await c.repo.run("INSERT INTO people(id,name,email,public_name) VALUES('guest-test','Hoài An','guest@example.test',1)");
  await c.repo.run("INSERT INTO registrations(event,person,status,weight) VALUES('city-form','guest-test','approved',10)");
  const named = (await call('/search', { query: 'Hoài An đăng ký sự kiện nào?' })).json;
  assert.deepEqual(named.events.map((e) => e.id), ['city-form']);
  assert.deepEqual(named.people.map((p) => p.id), ['guest-test']);
});

test('a new private member joins the workshop and returns to the same registration with demo login off', async () => {
  process.env.GS_DEMO_LOGIN = 'off';
  try {
    const account = { name: '  Test Member  ', email: ' NewMember@Example.Test ', password: ' test password ' };
    const auth = { email: 'newmember@example.test', password: account.password };
    const initial = (await call('/state')).json.events.find((event) => event.id === 'b');
    const signup = await call('/auth/signup', account);
    assert.equal(signup.code, 200);
    assert.ok(signup.cookie);
    const person = signup.json.currentUser;
    assert.equal(person.email, auth.email);
    assert.equal(person.name, 'Test Member');
    assert.equal(person.role, 'member');
    assert.equal(person.score, 1);
    assert.equal(signup.json.demoEnabled, false);
    assert.equal((await call('/auth/demo', { persona: 'member' })).code, 403);

    for (let i = 0; i < 2; i++) {
      const registered = await call('/events/b/register', {}, signup.cookie);
      assert.equal(registered.code, 200);
      const workshop = registered.json.events.find((event) => event.id === 'b');
      assert.equal(workshop.heat, initial.heat + 1);
      assert.equal(workshop.registrationCount, initial.registrationCount + 1);
      assert.equal(workshop.registrations.find((r) => r.personId === person.id).status, 'approved');
    }
    const guest = JSON.stringify((await call('/state')).json);
    for (const value of [person.id, auth.email, person.name, account.password]) assert.ok(!guest.includes(value));
    assert.equal((await call('/admin/grant', { personId: 'builder' }, signup.cookie)).code, 403);
    assert.equal((await call('/auth/login', { ...auth, password: 'wrong password' }, signup.cookie)).code, 401);
    assert.equal((await call('/state', undefined, signup.cookie)).json.currentUser.id, person.id);
    assert.equal((await call('/auth/logout', {}, signup.cookie)).code, 200);
    assert.equal((await call('/state', undefined, signup.cookie)).json.currentUser, null);

    const back = await call('/auth/login', auth);
    assert.equal(back.code, 200);
    assert.notEqual(back.cookie, signup.cookie);
    assert.equal(back.json.currentUser.id, person.id);
    const workshop = (await call('/state', undefined, back.cookie)).json.events.find((event) => event.id === 'b');
    assert.equal(workshop.registrations.find((r) => r.personId === person.id).status, 'approved');
  } finally {
    delete process.env.GS_DEMO_LOGIN;
  }
});

test('signup validates the input and only creates credentials for an unused email', async () => {
  const account = { name: 'Public Test', email: 'signup-test@example.test', password: 'fixture pass' };
  for (const invalid of [
    { name: ' ' }, { name: 'x'.repeat(161) }, { email: 'invalid' }, { email: 'e'.repeat(250) + '@example.test' },
    { password: '1234567' }, { password: 'p'.repeat(129) }, { publicProfile: 'false' },
    { role: 'admin' }, { score: 55 }, { personId: 'builder' },
  ]) {
    assert.equal((await call('/auth/signup', { ...account, ...invalid })).code, 400);
  }
  assert.equal(await c.repo.byEmail(account.email), undefined);
  const importedEmail = 'imported-account-test@example.test';
  const csv = 'Name,Email,Approval Status\nGuest,' + importedEmail + ',approved';
  assert.equal((await call('/events/a/import', { csv }, host)).code, 200);
  for (const email of [importedEmail, 'ADMIN@example.test']) {
    assert.equal((await call('/auth/signup', { ...account, email })).code, 409);
    assert.equal((await call('/auth/login', { email, password: account.password })).code, 401);
  }

  const attempts = await Promise.all([
    call('/auth/signup', { ...account, publicProfile: true }),
    call('/auth/signup', { ...account, email: account.email.toUpperCase(), publicProfile: true }),
  ]);
  assert.deepEqual(attempts.map((r) => r.code).sort(), [200, 409]);
  const person = attempts.find((r) => r.code === 200).json.currentUser;
  const guest = (await call('/state')).json;
  assert.equal(guest.people.find((p) => p.id === person.id).name, account.name);
  assert.ok(!JSON.stringify(guest).includes(account.email));
  assert.ok(!JSON.stringify(guest).includes(account.password));

  const other = await call('/auth/signup', { ...account, email: 'another-account@example.test' });
  assert.equal(other.code, 200);
  const stored = (id) => c.repo.one('SELECT salt,hash FROM account_passwords WHERE person=?', id);
  assert.notDeepEqual((await stored(person.id)).salt, (await stored(other.json.currentUser.id)).salt);
  assert.notDeepEqual((await stored(person.id)).hash, (await stored(other.json.currentUser.id)).hash);
});

test('a session write failure rolls back signup and preserves the previous session', async () => {
  const cookie = await login('friend');
  const account = { name: 'Rollback Test', email: 'rollback@example.test', password: 'fixture pass' };
  const counts = () => c.repo.one('SELECT (SELECT count(*) FROM people) AS people, count(*) AS passwords FROM account_passwords');
  const before = await counts();
  await c.repo.exec("CREATE TEMP TRIGGER refuse_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT,'fixture'); END");
  try {
    assert.equal((await call('/auth/signup', account, cookie)).code, 500);
  } finally {
    await c.repo.exec('DROP TRIGGER refuse_session');
  }
  assert.equal(await c.repo.byEmail(account.email), undefined);
  assert.deepEqual(await counts(), before);
  assert.equal((await call('/state', undefined, cookie)).json.currentUser.id, 'friend');
});


test('daily AI quota serializes concurrent requests and enforces the global budget', async () => {
  const repo = new Repository(':memory:');
  try {
    const onePerson = await Promise.all(Array.from({ length: 12 }, () => repo.takeSearchQuota('one')));
    assert.equal(onePerson.filter(Boolean).length, 10);
    const remaining = await Promise.all(
      Array.from({ length: 194 }, (_, i) => repo.takeSearchQuota('other-' + i)),
    );
    assert.equal(remaining.filter(Boolean).length, 190);
    assert.equal(await repo.takeSearchQuota('unused'), false);
  } finally {
    await repo.close();
  }
});
