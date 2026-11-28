import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';

export type Person = {
  id: string;
  name: string;
  email: string;
  role: string;
  public_name: number;
  base: number;
  bonus: number;
  credential: string;
  signature: string | null;
};
export type Registration = {
  event: string;
  person: string;
  status: string;
  weight: number;
  checked: number;
  source_time: number | null;
};

const defaultEvents = [
  {
    id: 'a',
    title: 'Solana Build Day',
    source: 'luma',
    date: '2026-12-05',
    city: 'Đà Nẵng',
    level: 'Intermediate',
    club: 'CLB A',
    topics: ['Solana', 'Builder'],
    description: 'Ngày xây dựng sản phẩm cùng cộng đồng Solana tại Đà Nẵng.',
  },
  {
    id: 'b',
    title: 'Solana Workshop',
    source: 'form',
    date: '2026-12-12',
    city: 'Đà Nẵng',
    level: 'Beginner',
    club: 'CLB B',
    topics: ['Solana', 'Workshop'],
    description: 'Workshop thực hành Solana cho người mới tại Đà Nẵng.',
  },
];
type CatalogRow = Omit<(typeof defaultEvents)[number], 'topics'> & { topics: string };

export class Repository {
  readonly db: DatabaseSync;
  constructor(path = process.env.GS_DB_PATH || 'data/gathersignal.sqlite') {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, source TEXT NOT NULL CHECK(source IN ('form','luma')),
        date TEXT NOT NULL, city TEXT NOT NULL, level TEXT NOT NULL, club TEXT NOT NULL,
        topics TEXT NOT NULL CHECK(json_valid(topics) AND json_type(topics)='array'), description TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS people (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE,
        role TEXT NOT NULL DEFAULT 'member', public_name INTEGER NOT NULL DEFAULT 0,
        base INTEGER NOT NULL DEFAULT 10, bonus INTEGER NOT NULL DEFAULT 0 CHECK(bonus BETWEEN 0 AND 9),
        credential TEXT NOT NULL DEFAULT 'none', signature TEXT UNIQUE
      );
      CREATE TABLE IF NOT EXISTS registrations (
        event TEXT NOT NULL, person TEXT NOT NULL REFERENCES people(id), status TEXT NOT NULL,
        weight INTEGER NOT NULL, checked INTEGER NOT NULL DEFAULT 0, source_time INTEGER,
        PRIMARY KEY(event,person)
      );
      CREATE TABLE IF NOT EXISTS attendance (
        event TEXT NOT NULL, person TEXT NOT NULL REFERENCES people(id), PRIMARY KEY(event,person)
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY, person TEXT NOT NULL REFERENCES people(id), expires INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS imports (
        event TEXT NOT NULL, digest TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(event,digest)
      );
      CREATE TABLE IF NOT EXISTS wallet_links (
        person TEXT PRIMARY KEY REFERENCES people(id), address TEXT UNIQUE NOT NULL, verified_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reviews (
        person TEXT PRIMARY KEY REFERENCES people(id), reviewer TEXT NOT NULL REFERENCES people(id),
        reason TEXT NOT NULL, reviewed_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS wallet_challenges (
        session TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE, address TEXT NOT NULL,
        message TEXT NOT NULL, expires INTEGER NOT NULL
      );
    `);
    const personas = [
      ['member', 'Linh', 'member', 1],
      ['friend', 'Minh', 'member', 1],
      ['builder', 'An', 'member', 1],
      ['host', 'Host CLB A', 'host', 0],
      ['admin', 'Admin GatherSignal', 'admin', 0],
    ] as const;
    this.transaction(() => {
      for (const event of defaultEvents) {
        this.run(
          `INSERT INTO events(id,title,source,date,city,level,club,topics,description)
           VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,
          event.id, event.title, event.source, event.date, event.city, event.level, event.club,
          JSON.stringify(event.topics), event.description,
        );
      }
      for (const [id, name, role, visible] of personas) {
        const email = (process.env['GS_' + id.toUpperCase() + '_EMAIL'] || id + '@example.test')
          .trim()
          .toLowerCase();
        if (!validEmail(email)) throw Error('Invalid local persona email configuration');
        this.run(
          `INSERT INTO people(id,name,email,role,public_name) VALUES(?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET email=excluded.email`,
          id,
          name,
          email,
          role,
          visible,
        );
      }
    });
  }
  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args);
  }
  one<T>(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).get(...args) as T | undefined;
  }
  list<T>(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).all(...args) as T[];
  }
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }
  person(id: string) {
    return this.one<Person>('SELECT * FROM people WHERE id=?', id);
  }
  events() {
    return this.list<CatalogRow>('SELECT * FROM events ORDER BY date,id')
      .map((event) => ({ ...event, topics: JSON.parse(event.topics) as string[] }));
  }
  byEmail(email: string) {
    return this.one<Person>('SELECT * FROM people WHERE email=?', email);
  }
  registration(event: string, id: string) {
    return this.one<Registration>('SELECT * FROM registrations WHERE event=? AND person=?', event, id);
  }
  wallet(id: string) {
    return (
      this.one<{ address: string }>('SELECT address FROM wallet_links WHERE person=?', id)?.address || null
    );
  }
  newSession(id: string) {
    const token = randomBytes(32).toString('hex');
    this.run('DELETE FROM sessions WHERE expires<=?', Date.now());
    this.run('INSERT INTO sessions VALUES(?,?,?)', digest(token), id, Date.now() + 8 * 3600_000);
    return token;
  }
  session(token: string) {
    return this.one<Person>(
      'SELECT p.* FROM people p JOIN sessions s ON s.person=p.id WHERE s.token=? AND s.expires>?',
      digest(token),
      Date.now(),
    );
  }
  revoke(token: string) {
    this.run('DELETE FROM sessions WHERE token=?', digest(token));
  }
}
export function digest(text: string) {
  return createHash('sha256').update(text).digest('hex');
}
export function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email);
}
