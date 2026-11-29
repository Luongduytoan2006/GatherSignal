const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { Repository } = require('../dist/database');
const { seedShowcase } = require('../scripts/seed-showcase.cjs');

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'gs-showcase-'));
  const path = join(dir, 'test.sqlite');
  const repo = new Repository(path);
  t.after(async () => {
    await repo.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return { path, repo };
}

test('showcase seeds one consistent, synthetic calendar and preserves existing people and later activity', async (t) => {
  const { path, repo } = fixture(t);
  await repo.run("UPDATE people SET email='custom-persona@example.invalid',bonus=2 WHERE id='member'");
  await repo.run("INSERT INTO registrations(event,person,status,weight) VALUES('a','member','approved',12)");
  const original = await repo.person('member');
  const counts = seedShowcase(path);
  assert.deepEqual(counts, { events: 14, people: 45, registrations: 307, attendance: 59, reviews: 17 });
  assert.deepEqual(await repo.person('member'), original);
  assert.equal((await repo.registration('a', 'member')).weight, 12);
  assert.equal((await repo.one('SELECT count(*) AS n FROM events')).n, 16);
  const people = await repo.list("SELECT * FROM people WHERE id LIKE 'showcase-%'");
  assert.equal(people.length, counts.people);
  assert.deepEqual(new Set(people.map((p) => p.base)), new Set([10, 100, 250, 550]));
  for (const p of people) {
    assert.match(p.email, /@showcase\.invalid$/);
    assert.equal(p.public_name, 1);
    assert.equal(p.role, 'member');
    assert.equal(p.signature, null);
    assert.ok(['none', 'demo'].includes(p.credential));
    const review = await repo.one('SELECT * FROM reviews WHERE person=?', p.id);
    assert.equal(Boolean(review), p.credential === 'demo');
    if (review) assert.ok(review.reason.includes('Hồ sơ giả lập mốc ' + p.base / 10 + ' điểm'));
    else assert.equal(p.base, 10);
    const entries = await repo.list(
      'SELECT e.date,r.*,a.person AS attended FROM registrations r JOIN events e ON e.id=r.event LEFT JOIN attendance a ON a.person=r.person AND a.event=r.event WHERE r.person=? ORDER BY e.date',
      p.id,
    );
    let bonus = 0;
    for (const row of entries) {
      assert.equal(row.weight, row.status === 'approved' ? p.base + bonus : 0);
      assert.equal(Boolean(row.checked), Boolean(row.attended));
      if (row.checked) {
        assert.ok(row.date < '2026-11-28');
        assert.equal(row.status, 'approved');
        bonus++;
      }
    }
    assert.equal(p.bonus, Math.min(bonus, 9));
  }
  assert.equal((await repo.one('SELECT COUNT(*) AS n FROM wallet_links')).n, 0);
  for (const id of ['a', 'b']) {
    assert.ok((await repo.one("SELECT SUM(weight) AS hot FROM registrations WHERE event=? AND status='approved' AND person LIKE 'showcase-%'", id)).hot > 0);
  }
  await repo.run("UPDATE registrations SET status='cancelled' WHERE event='b' AND person IN (SELECT person FROM registrations WHERE event='b' LIMIT 1)");
  const snapshot = () => Promise.all(['events', 'people', 'registrations', 'reviews', 'attendance'].map(
    (table) => repo.list('SELECT * FROM ' + table + ' ORDER BY rowid'),
  ));
  const beforeRerun = await snapshot();
  assert.deepEqual(seedShowcase(path), { alreadySeeded: true });
  assert.deepEqual(await snapshot(), beforeRerun);
});

test('showcase refuses a missing database or conflicting identity and rolls back all inserts', async (t) => {
  const { path, repo } = fixture(t);
  const missing = path + '.missing';
  assert.throws(() => seedShowcase(missing), /ENOENT/);
  assert.equal(existsSync(missing), false);
  await repo.run("INSERT INTO people(id,name,email) VALUES('other','Other','builder-10@showcase.invalid')");
  assert.throws(() => seedShowcase(path), /UNIQUE constraint/);
  assert.equal((await repo.one('SELECT COUNT(*) AS n FROM events')).n, 2);
  assert.equal((await repo.one("SELECT COUNT(*) AS n FROM people WHERE id LIKE 'showcase-%'")).n, 0);
  assert.equal((await repo.one('SELECT COUNT(*) AS n FROM reviews')).n, 0);
  assert.equal((await repo.person('other')).name, 'Other');
  assert.equal((await repo.one("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='showcase_seeds'")).n, 0);
});
