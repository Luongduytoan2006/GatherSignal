const { mkdtempSync, rmSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { Repository } = require('../dist/database');
const { seedShowcase } = require('./seed-showcase.cjs');

async function seedCloud() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for the cloud seed');
  const scratch = mkdtempSync(join(tmpdir(), 'gathersignal-cloud-seed-'));
  const file = join(scratch, 'showcase.sqlite');
  let fixture;
  let cloud;
  try {
    // Generate fixture rows in a new database and export only showcase identities and activity.
    const local = new Repository(file);
    try {
      await local.ready;
    } finally {
      await local.close();
    }
    seedShowcase(file);
    fixture = new DatabaseSync(file, { readOnly: true });
    cloud = new Repository();
    await cloud.ready;
    const imported = await cloud.transaction(async (tx) => {
      for (const [table, filter] of [
        ['events', "id LIKE 'showcase-%'"],
        ['people', "id LIKE 'showcase-member-%'"],
        ['registrations', "person LIKE 'showcase-member-%'"],
        ['attendance', "person LIKE 'showcase-member-%'"],
        ['reviews', "person LIKE 'showcase-member-%'"],
      ]) {
        const rows = fixture.prepare(`SELECT * FROM ${table} WHERE ${filter}`).all();
        for (const row of rows) {
          const columns = Object.keys(row);
          await tx.run(
            `INSERT INTO ${table}(${columns.join(',')}) VALUES(${columns.map(() => '?').join(',')}) ON CONFLICT DO NOTHING`,
            ...Object.values(row),
          );
        }
      }
      return await tx.run(
        `INSERT INTO events(id,title,source,date,city,level,club,topics,description)
         VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
        'welcome-first-2026', 'Workshop chào thành viên mới', 'form', '2026-12-01', 'Đà Nẵng',
        'Beginner', 'GatherSignal Club', '["Solana","Workshop"]', 'Buổi làm quen dành cho thành viên mới.',
      );
    });
    console.log(JSON.stringify({ seed: 'showcase', welcomeEventAdded: Boolean(imported.changes) }));
  } finally {
    if (cloud) await cloud.close();
    if (fixture) fixture.close();
    for (const suffix of ['', '-wal', '-shm']) rmSync(file + suffix, { force: true });
    rmdirSync(scratch);
  }
}

seedCloud().catch((error) => {
  console.error('Cloud showcase seed failed', error.code || error.name);
  process.exitCode = 1;
});
