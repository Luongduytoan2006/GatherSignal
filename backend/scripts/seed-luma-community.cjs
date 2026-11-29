const { createHash } = require('node:crypto');
const { Repository } = require('../dist/database');
const events = require('./luma-community-events.json');

const edition = 'luma-community-2026-11-v1';
const surnames = ['An', 'Bạch', 'Bình', 'Dương', 'Hà', 'Khánh', 'Lam', 'Minh', 'Thanh', 'Trần', 'Vũ'];
const givenNames = ['Mây', 'Trúc', 'Bảo', 'Khang', 'Phúc', 'Vi', 'Sơn', 'Đan'];
const prominent = [
  ['Mây Orbit', 55], ['Nhi Anchor', 55], ['Khoa Ledger', 47],
  ['Vy Nova', 42], ['Minh Drift', 36], ['Linh Atlas', 29],
];

function pick(key, limit) {
  return createHash('sha256').update(edition + ':' + key).digest().readUInt32BE(0) % limit;
}

async function seed() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  const repo = new Repository();
  try {
    await repo.ready;
    const results = await repo.transaction(async (db) => {
      await db.exec('CREATE TABLE IF NOT EXISTS community_seed_runs (id TEXT PRIMARY KEY)');
      if (await db.one('SELECT id FROM community_seed_runs WHERE id=?', edition)) return { alreadySeeded: true };
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
      const people = [...prominent, ...surnames.flatMap((surname) => givenNames.map((name) => {
        const fullName = surname + ' ' + name;
        const tier = pick(fullName + '-tier', 100);
        const score = tier < 66 ? 1 + pick(fullName + '-score', 5)
          : tier < 93 ? 6 + pick(fullName + '-score', 10) : 16 + pick(fullName + '-score', 10);
        return [fullName, score];
      }))].map(([name, score], index) => ({
        id: 'luma-community-' + (index + 1), name, score, bonus: 0, featured: index < prominent.length,
      }));
      for (const p of people) {
        await db.run(
          'INSERT INTO people(id,name,email,public_name,base,credential) VALUES(?,?,?,1,?,?)',
          p.id, p.name + ' (Demo)', p.id + '@gathersignal.example.test', p.score * 10, p.featured ? 'demo' : 'none',
        );
        if (p.featured) {
          await db.run(
            'INSERT INTO reviews(person,reviewer,reason,reviewed_at) VALUES(?,?,?,?)',
            p.id, 'admin', 'Hồ sơ hư cấu. Mốc dành cho builder nổi bật trong cộng đồng mô phỏng.', '2026-11-01T00:00:00Z',
          );
        }
      }
      const summaries = [];
      for (const [i, event] of [...events].sort((a, b) => a.date.localeCompare(b.date)).entries()) {
        const id = 'luma-demo-' + event.slug;
        await db.run(
          'INSERT INTO events(id,title,source,date,city,level,club,topics,description) VALUES(?,?,?,?,?,?,?,?,?)',
          id, event.title, 'luma', event.date, event.city, event.level, event.club, JSON.stringify(event.topics),
          event.description,
        );
        const roster = [...people].sort((a, b) => pick(id + a.id, 0x100000000) - pick(id + b.id, 0x100000000))
          .filter((p) => !p.featured);
        const participants = [people[i % prominent.length], people[(i + 2) % prominent.length],
          ...roster.slice(0, 16 + pick(id + '-attendance', 44))];
        const summary = { id, approved: 0, pending: 0, cancelled: 0, checkedIn: 0, heat: 0 };
        for (const [pos, p] of participants.entries()) {
          const draw = pick(id + p.id + '-status', 100);
          const status = pos < 2 || draw < 83 ? 'approved' : draw < 95 ? 'pending' : 'cancelled';
          const weight = status === 'approved' ? p.score * 10 + p.bonus : 0;
          const checked = status === 'approved' && event.date < today && pick(id + p.id + '-checkin', 100) < 75;
          await db.run(
            'INSERT INTO registrations(event,person,status,weight,checked,source_time) VALUES(?,?,?,?,?,?)',
            id, p.id, status, weight, Number(checked), Date.parse(event.date + 'T00:00:00Z') - 172800000,
          );
          if (checked) {
            await db.run('INSERT INTO attendance(event,person) VALUES(?,?)', id, p.id);
            p.bonus = Math.min(9, p.bonus + 1);
            await db.run('UPDATE people SET bonus=? WHERE id=?', p.bonus, p.id);
            summary.checkedIn++;
          }
          summary[status]++;
          summary.heat += weight;
        }
        summary.heat /= 10;
        summaries.push(summary);
      }
      await db.run('INSERT INTO community_seed_runs(id) VALUES(?)', edition);
      return { syntheticProfiles: people.length, featured: prominent.length, events: summaries };
    });
    console.log(JSON.stringify(results));
  } finally {
    await repo.close();
  }
}

seed().catch((error) => {
  console.error('Luma community seed failed', error.code || error.name);
  process.exitCode = 1;
});
